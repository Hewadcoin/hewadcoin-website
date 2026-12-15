-- HDC Trading v2: database-event-only candles for deposits, staking, mining, gifts,
-- neutral conversion dojis, and downward withdrawals. No synthetic/demo market ticks.
CREATE OR REPLACE FUNCTION public.hwc_public_trading_market_data(p_period text DEFAULT '24h')
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
WITH
caller AS (
  SELECT auth.uid() AS user_id,
         COALESCE((auth.jwt()->>'is_anonymous')::boolean,false) AS is_anonymous
),
rate_data AS (
  SELECT
    COALESCE((SELECT r.rate FROM public.exchange_rates r
      WHERE r.base_asset='HDC' AND r.quote_asset='USD' AND r.active
      ORDER BY r.updated_at DESC LIMIT 1), 0::numeric) AS usd_rate,
    COALESCE((SELECT r.rate FROM public.exchange_rates r
      WHERE r.base_asset='HDC' AND r.quote_asset='AFN' AND r.active
      ORDER BY r.updated_at DESC LIMIT 1), 0::numeric) AS afn_rate
),
base_params AS (
  SELECT
    CASE WHEN p_period IN ('24h','1w','1m','1y','all') THEN p_period ELSE '24h' END AS period,
    CASE
      WHEN p_period='24h' THEN 1800
      WHEN p_period='1w' THEN 10800
      WHEN p_period='1m' THEN 43200
      WHEN p_period='1y' THEN 604800
      ELSE 86400
    END::integer AS bucket_seconds
),
first_stake AS (
  SELECT min(wt.created_at) AS first_at
  FROM public.wallet_transactions wt
  WHERE wt.asset='HDC' AND wt.status='completed'
    AND wt.transaction_type='debit' AND wt.amount < 0
    AND wt.description='HDC Digital Staking principal locked'
),
raw_events AS (
  -- Principal committed to staking and staking profit both represent positive HDC activity.
  SELECT wt.created_at AS event_at, 'staking'::text AS kind,
         abs(wt.amount)::numeric AS amount, 1::integer AS direction,
         wt.id::text || ':staking' AS event_key
  FROM public.wallet_transactions wt
  WHERE wt.asset='HDC' AND wt.status='completed'
    AND wt.transaction_type='debit' AND wt.amount < 0
    AND wt.description='HDC Digital Staking principal locked'

  UNION ALL

  SELECT wt.created_at, 'staking_reward'::text,
         abs(wt.amount)::numeric, 1::integer, wt.id::text || ':stake-reward'
  FROM public.wallet_transactions wt
  WHERE wt.asset='HDC' AND wt.status='completed'
    AND wt.transaction_type='credit' AND wt.amount > 0
    AND wt.description ILIKE 'Daily staking profit%'

  UNION ALL

  -- HDC deposits and fiat deposits normalized to HDC-equivalent units.
  SELECT wt.created_at, 'deposit'::text,
         CASE
           WHEN wt.asset='HDC' THEN abs(wt.amount)::numeric
           WHEN wt.asset='USD' THEN abs(wt.amount)::numeric / NULLIF(rd.usd_rate,0)
           WHEN wt.asset='AFN' THEN abs(wt.amount)::numeric / NULLIF(rd.afn_rate,0)
           ELSE 0::numeric
         END,
         1::integer, wt.id::text || ':deposit'
  FROM public.wallet_transactions wt
  CROSS JOIN rate_data rd
  WHERE wt.status='completed'
    AND wt.asset IN ('HDC','USD','AFN')
    AND (wt.transaction_type='deposit'
      OR (wt.transaction_type='credit' AND wt.description ILIKE '%deposit%approved%'))

  UNION ALL

  -- Actual completed mining rewards.
  SELECT wt.created_at, 'mining'::text,
         abs(wt.amount)::numeric, 1::integer, wt.id::text || ':mining'
  FROM public.wallet_transactions wt
  WHERE wt.asset='HDC' AND wt.status='completed'
    AND wt.transaction_type='credit' AND wt.amount > 0
    AND wt.description ILIKE '%mining%reward%'

  UNION ALL

  -- Actual daily/special gift rewards credited to HDC.
  SELECT wt.created_at, 'gift'::text,
         abs(wt.amount)::numeric, 1::integer, wt.id::text || ':gift'
  FROM public.wallet_transactions wt
  WHERE wt.asset='HDC' AND wt.status='completed'
    AND wt.transaction_type='credit' AND wt.amount > 0
    AND wt.description ILIKE '%gift%reward%'

  UNION ALL

  -- Conversion remains neutral (doji); only the HDC-side ledger records are counted.
  SELECT min(wt.created_at), 'conversion'::text,
         sum(abs(wt.amount))::numeric, 0::integer,
         min(wt.id::text) || ':conversion'
  FROM public.wallet_transactions wt
  WHERE wt.asset='HDC' AND wt.status='completed'
    AND wt.description ILIKE 'Asset conversion%'
  GROUP BY wt.user_id, wt.created_at

  UNION ALL

  -- Withdrawals decrease the illustrative activity index, normalized to HDC units.
  SELECT wt.created_at, 'withdrawal'::text,
         CASE
           WHEN wt.asset='HDC' THEN abs(wt.amount)::numeric
           WHEN wt.asset='USD' THEN abs(wt.amount)::numeric / NULLIF(rd.usd_rate,0)
           WHEN wt.asset='AFN' THEN abs(wt.amount)::numeric / NULLIF(rd.afn_rate,0)
           ELSE 0::numeric
         END,
         -1::integer, wt.id::text || ':withdrawal'
  FROM public.wallet_transactions wt
  CROSS JOIN rate_data rd
  WHERE wt.status='completed'
    AND (wt.transaction_type='withdrawal'
      OR wt.description ILIKE '%withdrawal completed%')
    AND wt.asset IN ('HDC','USD','AFN')
),
events AS (
  SELECT re.*
  FROM raw_events re
  CROSS JOIN first_stake fs
  WHERE re.event_at IS NOT NULL AND re.amount > 0
    AND fs.first_at IS NOT NULL
    AND re.event_at >= fs.first_at
),
event_moves AS (
  SELECT e.*,
    LEAST(0.015::numeric,
      GREATEST(0.0005::numeric,
        0.003::numeric * ln(1 + e.amount / 1000000.0)
      )
    ) AS move_size
  FROM events e
),
event_returns AS (
  SELECT m.*,
    CASE WHEN direction > 0 THEN ln(1 + move_size)
         WHEN direction < 0 THEN ln(1 - move_size)
         ELSE 0::numeric END AS log_return
  FROM event_moves m
),
indexed_events AS (
  SELECT e.*,
    exp(COALESCE(sum(log_return) OVER (
      ORDER BY event_at,event_key
      ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
    ),0))::numeric AS open_index,
    exp(sum(log_return) OVER (
      ORDER BY event_at,event_key
      ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ))::numeric AS close_index
  FROM event_returns e
),
event_candles AS (
  SELECT ie.*,
    CASE WHEN direction=0
      THEN greatest(open_index,close_index)*(1+move_size*0.25)
      ELSE greatest(open_index,close_index) END AS high_index,
    CASE WHEN direction=0
      THEN least(open_index,close_index)*(1-move_size*0.25)
      ELSE least(open_index,close_index) END AS low_index
  FROM indexed_events ie
),
current_index AS (
  SELECT COALESCE(
    (SELECT close_index FROM event_candles ORDER BY event_at DESC,event_key DESC LIMIT 1),
    1::numeric
  ) AS idx
),
window_params AS (
  SELECT bp.period,bp.bucket_seconds,
    CASE
      WHEN bp.period='all' THEN COALESCE((SELECT min(event_at) FROM event_candles),now())
      ELSE greatest(
        CASE bp.period
          WHEN '24h' THEN now()-interval '24 hours'
          WHEN '1w' THEN now()-interval '7 days'
          WHEN '1m' THEN now()-interval '30 days'
          ELSE now()-interval '365 days'
        END,
        COALESCE((SELECT min(event_at) FROM event_candles),now())
      )
    END AS start_at
  FROM base_params bp
),
bucket_events AS (
  SELECT
    to_timestamp(floor(extract(epoch FROM e.event_at)/wp.bucket_seconds)*wp.bucket_seconds) AS bucket_at,
    e.*
  FROM event_candles e
  CROSS JOIN window_params wp
  WHERE e.event_at >= wp.start_at
),
bucket_rows AS (
  SELECT be.*,
    first_value(open_index) OVER (PARTITION BY bucket_at ORDER BY event_at,event_key) AS first_open,
    last_value(close_index) OVER (
      PARTITION BY bucket_at ORDER BY event_at,event_key
      ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
    ) AS last_close
  FROM bucket_events be
),
bucket_agg AS (
  SELECT bucket_at,
    max(first_open) AS open_index,
    max(last_close) AS close_index,
    max(high_index) AS high_index,
    min(low_index) AS low_index,
    sum(amount)::numeric AS volume
  FROM bucket_rows
  GROUP BY bucket_at
),
bucket_series AS (
  SELECT gs AS bucket_at
  FROM window_params wp
  CROSS JOIN LATERAL generate_series(
    to_timestamp(floor(extract(epoch FROM wp.start_at)/wp.bucket_seconds)*wp.bucket_seconds),
    to_timestamp(floor(extract(epoch FROM now())/wp.bucket_seconds)*wp.bucket_seconds),
    make_interval(secs => wp.bucket_seconds)
  ) gs
),
filled_bars AS (
  SELECT bs.bucket_at,
    COALESCE(ba.open_index,prev.idx,1::numeric) AS open_index,
    COALESCE(ba.high_index,prev.idx,1::numeric) AS high_index,
    COALESCE(ba.low_index,prev.idx,1::numeric) AS low_index,
    COALESCE(ba.close_index,prev.idx,1::numeric) AS close_index,
    COALESCE(ba.volume,0::numeric) AS volume
  FROM bucket_series bs
  LEFT JOIN bucket_agg ba ON ba.bucket_at=bs.bucket_at
  LEFT JOIN LATERAL (
    SELECT ie.close_index AS idx
    FROM event_candles ie
    WHERE ie.event_at < bs.bucket_at
    ORDER BY ie.event_at DESC,ie.event_key DESC
    LIMIT 1
  ) prev ON true
),
last24 AS (
  SELECT * FROM event_candles WHERE event_at >= now()-interval '24 hours'
),
stats_raw AS (
  SELECT
    COALESCE(
      (SELECT close_index FROM event_candles
       WHERE event_at < now()-interval '24 hours'
       ORDER BY event_at DESC,event_key DESC LIMIT 1),
      (SELECT open_index FROM last24 ORDER BY event_at,event_key LIMIT 1),
      ci.idx
    ) AS open_index,
    COALESCE(
      (SELECT close_index FROM last24 ORDER BY event_at DESC,event_key DESC LIMIT 1),
      ci.idx
    ) AS close_index,
    COALESCE((SELECT max(high_index) FROM last24),ci.idx) AS event_high,
    COALESCE((SELECT min(low_index) FROM last24),ci.idx) AS event_low,
    COALESCE((SELECT sum(amount) FROM last24),0::numeric) AS volume
  FROM current_index ci
),
scaled_bars AS (
  SELECT fb.*,
    rd.usd_rate / NULLIF(ci.idx,0) AS scale_factor
  FROM filled_bars fb
  CROSS JOIN rate_data rd
  CROSS JOIN current_index ci
),
candle_json AS (
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'time',(extract(epoch FROM bucket_at)*1000)::bigint,
    'open',open_index*scale_factor,
    'high',high_index*scale_factor,
    'low',low_index*scale_factor,
    'close',close_index*scale_factor,
    'volume',volume
  ) ORDER BY bucket_at),'[]'::jsonb) AS candles
  FROM scaled_bars
)
SELECT jsonb_build_object(
  'price',rd.usd_rate,
  'change_24h',(sr.close_index/NULLIF(sr.open_index,0)-1)*100,
  'high_24h',greatest(sr.open_index,sr.close_index,sr.event_high)*rd.usd_rate/NULLIF(ci.idx,0),
  'low_24h',least(sr.open_index,sr.close_index,sr.event_low)*rd.usd_rate/NULLIF(ci.idx,0),
  'volume_hdc_24h',sr.volume,
  'volume_usdt_24h',sr.volume*rd.usd_rate,
  'candles',cj.candles
)
FROM rate_data rd
CROSS JOIN current_index ci
CROSS JOIN stats_raw sr
CROSS JOIN candle_json cj
CROSS JOIN caller c
WHERE c.user_id IS NOT NULL AND NOT c.is_anonymous;
$function$;

REVOKE ALL ON FUNCTION public.hwc_public_trading_market_data(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.hwc_public_trading_market_data(text) FROM anon;
GRANT EXECUTE ON FUNCTION public.hwc_public_trading_market_data(text) TO authenticated;
COMMENT ON FUNCTION public.hwc_public_trading_market_data(text) IS
'Aggregate-only, authenticated HDC activity-index candles. Completed deposits, staking, mining and gift rewards move up; withdrawals move down; conversions form neutral dojis. No demo ticks, user rows, order execution, spot or futures feed.';
