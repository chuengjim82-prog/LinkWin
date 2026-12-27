import type { FormFileTarget } from '@/types/File/FormFile'
import { ensureBucketName } from '@/api/File/FormFile'

export async function seaOrderFileTarget(orderId: number): Promise<FormFileTarget> {
  return {
    bucketName: await ensureBucketName(),
    appName: 'BZSS',
    areaName: 'Order',
    ownerKey: 'OdrHy',
    ownerId: orderId
  }
}
