import { Router } from 'express'
import { getAgencyPricePlans, saveAgencyPricePlans } from '../controllers/pricePlanController'
import { requireAgencyAuth, requireAgencyRole } from '../middleware/requireAgencyAuth'

const router = Router()
const canView = requireAgencyRole('SUPER_ADMIN', 'admin', 'agency', 'RECRUITER', 'staff', 'DOCUMENT_REVIEWER')
const canManage = requireAgencyRole('SUPER_ADMIN', 'admin', 'agency', 'RECRUITER', 'staff')

router.get('/', requireAgencyAuth, canView, getAgencyPricePlans)
router.put('/', requireAgencyAuth, canManage, saveAgencyPricePlans)

export default router
