import { Router } from 'express'
import {
  downloadEmployerDocumentsWithOtp,
  requestEmployerDocumentEmailCode,
  verifyEmployerDocumentEmailCode,
} from '../controllers/employerContractFileController'

const router = Router()
router.post('/:token/send-code', requestEmployerDocumentEmailCode)
router.post('/:token/verify', verifyEmployerDocumentEmailCode)
router.get('/:token/download', downloadEmployerDocumentsWithOtp)

export default router
