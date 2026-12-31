// Forward only the receipt fields. Never forward browser cookies or user headers.
export default async function checkoutStatus(request) {
  const headers = { 'Cache-Control': 'no-store' }
  const reject = status => new Response(null, { status, headers })
  if (request.method !== 'POST') return reject(405)
  if (Number(request.headers.get('content-length')) > 512) return reject(413)
  const receipt = await request.json().catch(() => null)
  if (typeof receipt?.product !== 'string' || typeof receipt.order !== 'string') return reject(400)
  const { product, order } = receipt
  if (product.length > 80 || order.length > 64) return reject(400)
  try {
    const response = await fetch('https://auth.alat.cc/api/v1/payments/product-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      redirect: 'error',
      body: JSON.stringify({ product, order }),
      signal: AbortSignal.timeout(7000),
    })
    if (!response.ok) return reject(response.status === 404 ? 404 : 502)
    const { status } = await response.json()
    if (!['pending', 'succeeded', 'failed', 'expired'].includes(status)) return reject(502)
    return Response.json({ status }, { headers })
  } catch {
    return reject(502)
  }
}

export const config = { path: '/api/checkout/status' }
