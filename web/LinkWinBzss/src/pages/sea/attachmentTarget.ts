import { ensureBucketName, type FormFileTarget } from '@/api/formFile'

export async function seaOrderFileTarget(orderId: number): Promise<FormFileTarget> {
  return {
    bucketName: await ensureBucketName(),
    appName: 'BZSS',
    areaName: 'Order',
    ownerKey: 'OdrHy',
    ownerId: orderId
  }
}
