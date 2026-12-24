import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { createHmac } from 'https://deno.land/std@0.168.0/node/crypto.ts'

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
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      bundleId,
    } = await req.json()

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

    // Verify Razorpay signature
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET')
    if (!razorpayKeySecret) {
      throw new Error('Razorpay secret not configured')
    }

    const generatedSignature = createHmac('sha256', razorpayKeySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex')

    if (generatedSignature !== razorpay_signature) {
      throw new Error('Invalid payment signature')
    }

    // Get bundle details
    const { data: bundle, error: bundleError } = await supabaseClient
      .from('exam_bundles')
      .select('*')
      .eq('id', bundleId)
      .single()

    if (bundleError || !bundle) {
      throw new Error('Bundle not found')
    }

    // Update payment transaction
    const { error: updateTransactionError } = await supabaseClient
      .from('payment_transactions')
      .update({
        razorpay_payment_id,
        razorpay_signature,
        status: 'completed',
        completed_at: new Date().toISOString(),
      })
      .eq('razorpay_order_id', razorpay_order_id)
      .eq('user_id', user.id)

    if (updateTransactionError) {
      console.error('Error updating transaction:', updateTransactionError)
    }

    // Check if user already purchased this bundle
    const { data: existingPurchase } = await supabaseClient
      .from('bundle_purchases')
      .select('id')
      .eq('user_id', user.id)
      .eq('bundle_id', bundleId)
      .eq('payment_status', 'completed')
      .single()

    if (existingPurchase) {
      // Already purchased, just return success
      return new Response(
        JSON.stringify({ success: true, message: 'Bundle already purchased' }),
        {
          headers: { ...headers, 'Content-Type': 'application/json' },
          status: 200,
        }
      )
    }

    // Create bundle purchase record
    const { error: purchaseError } = await supabaseClient
      .from('bundle_purchases')
      .insert({
        user_id: user.id,
        bundle_id: bundleId,
        amount_paid: bundle.price,
        payment_status: 'completed',
        razorpay_payment_id,
        razorpay_order_id,
        razorpay_signature,
      })

    if (purchaseError) {
      throw new Error(`Failed to create purchase record: ${purchaseError.message}`)
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Payment verified and bundle access granted',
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
