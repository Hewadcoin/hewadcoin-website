REVOKE ALL ON FUNCTION public.hwc_public_trading_market_data(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hwc_public_trading_market_data(text) TO authenticated;
