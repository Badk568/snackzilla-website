const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type OrderItem = {
  name?: string;
  qty?: number;
  price?: number;
  emoji?: string;
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function money(value: unknown) {
  const amount = Number(value || 0);
  return `Rs. ${amount.toLocaleString("en-PK")}`;
}

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatItems(items: OrderItem[] | null) {
  if (!Array.isArray(items) || items.length === 0) return "No items found";

  return items.map((item, index) => {
    const name = escapeHtml(item.name || `Item ${index + 1}`);
    const qty = Number(item.qty || 1);
    const price = money(item.price);
    return `${index + 1}. ${name} x${qty} - ${price}`;
  }).join("\n");
}

function formatOrderMessage(order: Record<string, unknown>) {
  const lat = order.latitude;
  const lng = order.longitude;
  const hasCoords = lat !== null && lat !== undefined && lng !== null && lng !== undefined;
  const mapsLink = hasCoords
    ? `https://www.google.com/maps?q=${lat},${lng}`
    : "Location not selected";
  const createdAt = order.created_at
    ? new Date(String(order.created_at)).toLocaleString("en-PK", { timeZone: "Asia/Karachi" })
    : "Not available";
  const notes = order.notes ? `\n<b>Notes:</b> ${escapeHtml(order.notes)}` : "";

  return [
    "<b>New SnackZilla Order</b>",
    "",
    `<b>Order ID:</b> ${escapeHtml(order.id)}`,
    `<b>Customer:</b> ${escapeHtml(order.customer_name)}`,
    `<b>Phone:</b> ${escapeHtml(order.phone)}`,
    `<b>Address:</b> ${escapeHtml(order.address)}`,
    `<b>Map:</b> ${escapeHtml(mapsLink)}`,
    "",
    "<b>Items:</b>",
    formatItems(order.cart_items as OrderItem[] | null),
    "",
    `<b>Subtotal:</b> ${money(order.subtotal)}`,
    `<b>Delivery Fee:</b> ${money(order.delivery_fee)}`,
    `<b>Total:</b> ${money(order.total)}`,
    `<b>Payment:</b> ${escapeHtml(order.payment_method)}`,
    notes,
    `<b>Order Time:</b> ${escapeHtml(createdAt)}`,
  ].filter(Boolean).join("\n");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ success: false, error: "Method not allowed" }, 405);
  }

  try {
    const body = await req.json().catch(() => ({}));
    const orderId = body.order_id;

    if (!orderId) {
      return jsonResponse({ success: false, error: "Missing order_id" }, 400);
    }

    const telegramBotToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
    const telegramChatId = Deno.env.get("TELEGRAM_CHAT_ID");
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || Deno.env.get("supabase_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("Supabase_SERVICE_ROLE_KEY");

    if (!telegramBotToken || !telegramChatId || !supabaseUrl || !serviceRoleKey) {
      return jsonResponse({
        success: false,
        error: "Missing required environment variables",
      }, 500);
    }

    const orderRes = await fetch(`${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(orderId)}&select=*`, {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
    });

    if (!orderRes.ok) {
      const error = await orderRes.text();
      return jsonResponse({ success: false, error: `Failed to fetch order: ${error}` }, 500);
    }

    const orders = await orderRes.json();
    const order = orders?.[0];

    if (!order) {
      return jsonResponse({ success: false, error: "Order not found" }, 404);
    }

    const message = formatOrderMessage(order);
    const telegramRes = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: telegramChatId,
        text: message,
        parse_mode: "HTML",
        disable_web_page_preview: false,
      }),
    });

    const telegramBody = await telegramRes.json().catch(() => ({}));

    if (!telegramRes.ok || telegramBody.ok === false) {
      return jsonResponse({
        success: false,
        error: "Telegram send failed",
        details: telegramBody,
      }, 500);
    }

    return jsonResponse({ success: true, message: "Telegram notification sent" });
  } catch (err) {
    return jsonResponse({
      success: false,
      error: err instanceof Error ? err.message : "Unknown server error",
    }, 500);
  }
});
