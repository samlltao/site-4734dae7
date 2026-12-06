import commerce from '../lib/beads/commerce.json' with { type: 'json' };

export const { free, enhanced, currency, disclosureVersion } = commerce;

export function planResponse() {
  return {
    plan: free.id,
    limits: free.limits,
    plans: [free, enhanced].map(tier => ({
      ...tier,
      currency,
      amount_usd: tier.amount_minor / 100,
    })),
    publicSalesAllowed: false,
  };
}
