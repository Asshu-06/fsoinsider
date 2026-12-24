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
    const { items, totalAmount } = await req.json()
    console.log('Received request:', { itemCount: items?.length, totalAmount })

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
      console.error('Auth error:', userError)
      throw new Error('Unauthorized')
    }

    console.log('User authenticated:', user.id)

    // Validate items
    if (!items || items.length === 0) {
      throw new Error('No items provided')
    }

    // Check for already purchased items
    const alreadyPurchased = []
    for (const item of items) {
      let query = supabaseClient
        .from('purchases')
        .select('id')
        .eq('user_id', user.id)
        .eq('payment_status', 'completed')

      if (item.type === 'ebook' && item.id) {
        query = query.eq('ebook_id', item.id)
      } else if (item.type === 'course' && item.id) {
        query = query.eq('course_id', item.id)
      } else if (item.type === 'bundle' && item.id) {
        query = query.eq('bundle_id', item.id)
      } else if (item.type === 'examination' && item.id) {
        query = query.eq('examination_id', item.id)
      }

      const { data: existing } = await query.maybeSingle()
      
      if (existing) {
        alreadyPurchased.push(item.title || item.id)
      }
    }

    if (alreadyPurchased.length > 0) {
      throw new Error(`You have already purchased: ${alreadyPurchased.join(', ')}. Please remove these items from your cart.`)
    }

    // Get Razorpay credentials
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID')
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET')

    if (!razorpayKeyId || !razorpayKeySecret) {
      console.error('Razorpay credentials missing')
      throw new Error('Razorpay credentials not configured')
    }

    console.log('Creating Razorpay order for amount:', totalAmount)

    // Validate minimum amount (Razorpay requires minimum ₹1)
    if (!totalAmount || totalAmount < 1) {
      throw new Error(`Invalid order amount: ₹${totalAmount}. Minimum order amount is ₹1`)
    }

    // Create Razorpay order
    const orderPayload = {
      amount: Math.round(totalAmount * 100), // Convert to paise
      currency: 'INR',
      receipt: `order_${user.id}_${Date.now()}`,
      notes: {
        user_id: user.id,
        item_count: items.length,
        items: items.map(item => `${item.type}:${item.id}`).join(',')
      },
    }

    console.log('Razorpay order payload:', orderPayload)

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
      console.error('Razorpay API error:', errorData)
      throw new Error(`Razorpay order creation failed: ${JSON.stringify(errorData)}`)
    }

    const orderData = await razorpayResponse.json()
    console.log('Razorpay order created:', orderData.id)

    // Create purchase records for each item
    console.log('Creating purchase records for', items.length, 'items')
    const purchasePromises = items.map(async (item) => {
      const purchaseData: any = {
        user_id: user.id,
        amount: item.price,
        currency: 'INR',
        payment_status: 'pending',
        razorpay_order_id: orderData.id,
        purchase_type: item.type
      }

      // Add appropriate ID field based on type
      if (item.type === 'ebook') {
        purchaseData.ebook_id = item.id
      } else if (item.type === 'course') {
        purchaseData.course_id = item.id
      } else if (item.type === 'bundle') {
        purchaseData.bundle_id = item.id
      } else if (item.type === 'examination') {
        purchaseData.examination_id = item.id
      }

      try {
        // Check if purchase record already exists
        let query = supabaseClient
          .from('purchases')
          .select('id, payment_status')
          .eq('user_id', user.id)

        if (item.type === 'ebook' && item.id) {
          query = query.eq('ebook_id', item.id)
        } else if (item.type === 'course' && item.id) {
          query = query.eq('course_id', item.id)
        } else if (item.type === 'bundle' && item.id) {
          query = query.eq('bundle_id', item.id)
        } else if (item.type === 'examination' && item.id) {
          query = query.eq('examination_id', item.id)
        }

        const { data: existing, error: queryError } = await query.maybeSingle()

        // If there's a query error (like invalid UUID), skip to creating new record
        if (queryError) {
          console.error('Query error for item', item.id, ':', queryError.message)
          // Continue to create new record
        } else if (existing) {
          // Update existing record
          const { error: updateError } = await supabaseClient
            .from('purchases')
            .update({
              payment_status: 'pending',
              razorpay_order_id: orderData.id,
              amount: item.price
            })
            .eq('id', existing.id)

          if (updateError) {
            console.error('Update error:', updateError)
            throw updateError
          }
          return existing.id
        }

        // Create new record
        const { data, error: insertError } = await supabaseClient
          .from('purchases')
          .insert(purchaseData)
          .select('id')
          .single()

        if (insertError) {
          console.error('Insert error:', insertError)
          throw insertError
        }
        return data.id
      } catch (itemError) {
        console.error('Error processing item:', item, itemError)
        throw new Error(`Failed to process item ${item.title}: ${itemError.message}`)
      }
    })

    const purchaseIds = await Promise.all(purchasePromises)
    console.log('All purchase records created:', purchaseIds)

    return new Response(
      JSON.stringify({
        orderId: orderData.id,
        amount: orderData.amount,
        currency: orderData.currency,
        purchaseIds: purchaseIds,
      }),
      {
        headers: { ...headers, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    console.error('Error in create-order:', error)
    console.error('Error stack:', error.stack)
    console.error('Error details:', {
      message: error.message,
      name: error.name,
      cause: error.cause
    })
    
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Unknown error occurred',
        details: error.toString()
      }),
      {
        headers: { ...headers, 'Content-Type': 'application/json' },
        status: 400,
      }
    )
  }
})
