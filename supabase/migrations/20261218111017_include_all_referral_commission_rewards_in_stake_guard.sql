CREATE OR REPLACE FUNCTION private.hwc_guard_referral_reward_stake_requirement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_referral_rewards numeric(30,8);
  v_required_stake numeric(30,8);
  v_balance_decrease numeric(30,8);
  v_stake_increase numeric(30,8);
begin
  v_balance_decrease := old.balance_hwc - new.balance_hwc;
  v_stake_increase := new.staked_hwc - old.staked_hwc;

  if auth.uid() is not null
     and auth.uid() = new.user_id
     and v_balance_decrease > 0
     and v_stake_increase < v_balance_decrease then
    select coalesce(sum(wt.amount), 0)
      into v_referral_rewards
      from public.wallet_transactions wt
     where wt.user_id = new.user_id
       and wt.asset = 'HDC'
       and wt.status = 'completed'
       and wt.amount > 0
       and (
         wt.transaction_type = 'referral_reward'
         or (
           wt.transaction_type = 'credit'
           and (
             wt.description ilike 'Simple referral staking commission%'
             or wt.description ilike 'Ambassador staking referral commission%'
           )
         )
       );

    v_required_stake := round(v_referral_rewards * 0.50, 8);
    if v_required_stake > 0 and new.staked_hwc < v_required_stake then
      raise exception
        'You must stake at least 50%% of your total referral rewards before spending or withdrawing HDC. Required: % HDC; currently staked: % HDC.',
        v_required_stake, new.staked_hwc
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$function$;