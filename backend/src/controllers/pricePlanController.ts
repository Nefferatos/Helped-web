import type { Request, Response } from 'express'
import { query, sql } from '../db'
import { getRequestAgencyId } from '../auth'

const isPlanList = (value: unknown): value is Array<Record<string, unknown>> =>
  Array.isArray(value) && value.length <= 200 && value.every((plan) => {
    if (!plan || typeof plan !== 'object' || Array.isArray(plan)) return false
    const item = plan as Record<string, unknown>
    return typeof item.id === 'string' && item.id.length <= 100 &&
      typeof item.name === 'string' && item.name.trim().length > 0 && item.name.length <= 160 &&
      Array.isArray(item.nationalities) && item.nationalities.length <= 20 && item.nationalities.every((x) => typeof x === 'string' && x.length <= 80) &&
      Array.isArray(item.maidTypes) && item.maidTypes.length <= 30 && item.maidTypes.every((x) => typeof x === 'string' && x.length <= 100) &&
      typeof item.isDefault === 'boolean' && !!item.fees && typeof item.fees === 'object' && !Array.isArray(item.fees) &&
      typeof item.note === 'string' && item.note.length <= 2000 && typeof item.comments === 'string' && item.comments.length <= 5000
  })

export const getAgencyPricePlans = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const result = await query(sql`SELECT plans FROM public.agency_price_plans WHERE agency_id = ${agencyId}`)
    return res.status(200).json({ plans: result.rows[0]?.plans ?? [] })
  } catch (error) {
    console.error('Failed to load agency price plans:', error)
    return res.status(500).json({ error: 'Failed to load price plans' })
  }
}

export const saveAgencyPricePlans = async (req: Request, res: Response) => {
  try {
    const plans: unknown = req.body?.plans
    if (!isPlanList(plans)) return res.status(400).json({ error: 'Invalid price plans' })
    if (new Set(plans.map((plan) => plan.id)).size !== plans.length) return res.status(400).json({ error: 'Price plan IDs must be unique' })
    for (const plan of plans) {
      const fees = plan.fees as Record<string, unknown>
      if (Object.values(fees).some((value) => typeof value !== 'string' || value.length > 80)) {
        return res.status(400).json({ error: 'Price plan fee values must be short text values' })
      }
    }
    const defaultPlans = plans.filter((plan) => plan.isDefault === true)
    if (defaultPlans.length > 1) return res.status(400).json({ error: 'Only one default price plan is allowed' })
    const agencyId = await getRequestAgencyId(req)
    await query(sql`INSERT INTO public.agency_price_plans (agency_id, plans, updated_at)
      VALUES (${agencyId}, ${JSON.stringify(plans)}::jsonb, now())
      ON CONFLICT (agency_id) DO UPDATE SET plans = EXCLUDED.plans, updated_at = now()`)
    return res.status(200).json({ plans })
  } catch (error) {
    console.error('Failed to save agency price plans:', error)
    return res.status(500).json({ error: 'Failed to save price plans' })
  }
}
