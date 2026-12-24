import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const allowedOrigins = [
  'https://fsoinsider.com',
  'https://www.fsoinsider.com',
  'https://fsoinsider.vercel.app'
]

const corsHeaders = (origin: string | null) => {
  const isAllowed = origin && allowedOrigins.includes(origin)
  return {
    'Access-Control-Allow-Origin': isAllowed ? origin : allowedOrigins[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
  }
}

serve(async (req) => {
  const origin = req.headers.get('origin')
  const headers = corsHeaders(origin)
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers })
  }

  try {
    const { bundleId } = await req.json()

    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    // Get user from JWT
    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser()

    if (userError || !user) {
      throw new Error('Unauthorized')
    }

    // Get bundle details
    const { data: bundle, error: bundleError } = await supabaseClient
      .from('exam_bundles')
      .select('*')
      .eq('id', bundleId)
      .eq('is_active', true)
      .single()

    if (bundleError || !bundle) {
      throw new Error('Bundle not found')
    }

    // Create Razorpay order
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID')
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET')

    if (!razorpayKeyId || !razorpayKeySecret) {
      throw new Error('Razorpay credentials not configured')
    }

    const orderPayload = {
      amount: bundle.price * 100, // Convert to paise
      currency: 'INR',
      receipt: `bundle_${bundleId}_${user.id}_${Date.now()}`,
      notes: {
        bundle_id: bundleId,
        user_id: user.id,
        bundle_name: bundle.name,
      },
    }

    const authHeader = 'Basic ' + btoa(`${razorpayKeyId}:${razorpayKeySecret}`)

    const razorpayResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify(orderPayload),
    })

    if (!razorpayResponse.ok) {
      const errorData = await razorpayResponse.json()
      throw new Error(`Razorpay order creation failed: ${JSON.stringify(errorData)}`)
    }

    const orderData = await razorpayResponse.json()

    // Store order details in payment_transactions table
    const { error: transactionError } = await supabaseClient
      .from('payment_transactions')
      .insert({
        user_id: user.id,
        bundle_id: bundleId,
        amount: bundle.price,
        currency: 'INR',
        razorpay_order_id: orderData.id,
        status: 'pending',
      })

    if (transactionError) {
      console.error('Error storing transaction:', transactionError)
      // Don't throw - order was created successfully
    }

    return new Response(
      JSON.stringify({
        orderId: orderData.id,
        amount: orderData.amount,
        currency: orderData.currency,
        bundleName: bundle.name,
      }),
      {
        headers: { ...headers, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    console.error('Error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...headers, 'Content-Type': 'application/json' },
        status: 400,
      }
    )
  }
})
