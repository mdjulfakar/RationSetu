
const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const app = express();

// ================= ADMIN PANEL PAGE =================

app.get("/admin/index.htm", (req, res) => {
  res.sendFile(path.join(__dirname, "admin", "index.htm"));
});

app.use(cors());
app.use(express.json({ limit: "2mb" }));

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const PORT = process.env.PORT || 3000;

// ================= ADMIN SECURITY =================

const adminSessions = new Set();

function requireAdmin(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");

  if (!token || !adminSessions.has(token)) {
    return res.status(401).json({
      success: false,
      message: "Admin login required"
    });
  }

  next();
}

// ================= CUSTOMER ORDER SECURITY =================

function customerOrderSecret() {
  return (
    process.env.CUSTOMER_ORDER_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ""
  );
}

function makeCustomerDeviceKey(deviceId) {
  const value = String(deviceId || '').trim();
  if (!/^[a-f0-9]{16,64}$/i.test(value)) throw new Error('Invalid Android device identifier');
  const secret = customerOrderSecret();
  if (!secret) throw new Error('Customer device security secret is not configured');
  return crypto.createHmac('sha256', secret).update('biljeo-android-device:' + value.toLowerCase()).digest('hex');
}

function makeCustomerOrderToken(orderId) {
  const secret = customerOrderSecret();

  if (!secret) {
    throw new Error("Customer order security secret is not configured");
  }

  return crypto
    .createHmac("sha256", secret)
    .update("rationsetu-customer-order:" + String(orderId))
    .digest("hex");
}

function safeTokenEqual(a, b) {
  if (
    typeof a !== "string" ||
    typeof b !== "string" ||
    !/^[a-f0-9]{64}$/i.test(a) ||
    !/^[a-f0-9]{64}$/i.test(b)
  ) {
    return false;
  }

  const first = Buffer.from(a, "hex");
  const second = Buffer.from(b, "hex");

  return (
    first.length === second.length &&
    crypto.timingSafeEqual(first, second)
  );
}

function requireCustomerOrderAccess(req, res, next) {
  try {
    const orderId = String(req.params.id || "").trim();
    const suppliedToken = String(
      req.headers.authorization || ""
    ).replace(/^Bearer\s+/i, "").trim();

    if (!orderId || !suppliedToken) {
      return res.status(401).json({
        success: false,
        message: "Order access is not available on this device."
      });
    }

    const expectedToken = makeCustomerOrderToken(orderId);

    if (!safeTokenEqual(suppliedToken, expectedToken)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this order."
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// ================= SHOP SETTINGS =================

const RATIONSETU_SETTINGS_FILE = "rationsetu-settings.json";

async function getRationSetuSettings() {
  const bucket =
    process.env.SUPABASE_PRODUCT_IMAGES_BUCKET || "product-images";

  const { data, error } = await supabase.storage
    .from(bucket)
    .download(RATIONSETU_SETTINGS_FILE);

  if (error || !data) {
    return {
      shop_address: "जटवारा चौक, पौसी, वार्ड नंबर 2, कुर्साकांटा, अररिया, बिहार",
      shop_lat: 26.409748,
      shop_lng: 87.406212,
      support_phone: "",
      radius_km: 15,
      delivery_base_charge: 40,
      delivery_additional_km_charge: 5,
      platform_fee: 5,
      weight_surcharge_per_5kg: 10
    };
  }

  try {
    return JSON.parse(await data.text());
  } catch (error) {
    throw new Error("Saved shop settings could not be read");
  }
}

// Calculate straight-line distance between GPS coordinates.
function rationsetuDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = value => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  );
}
// ================= SERVER CHECK =================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "RationSetu Backend is running"
  });
});

// ================= CUSTOMER: PRODUCTS =================

app.get("/api/products", async (req, res) => {
  try { 
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("name");

    if (error) {
      return res.status(500).json({
        success: false,
        error: error.message
      });
    }

    res.json({
      success: true,
      products: data
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================= CUSTOMER: ACTIVE OFFERS =================

app.get("/api/offers", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("rationsetu_offers")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }

    return res.json({
      success: true,
      offers: data || []
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================= CUSTOMER: PLACE COD ORDER =================

app.post("/api/orders", async (req, res) => {
  try {
    const {
      customer_name,
      address,
      pin_code,
      items,
      total_amount,
      customer_lat,
      customer_lng,
    } = req.body;

    const submittedPhone = String(req.body.mobile || "").replace(/\D/g, "");
    let deviceKey = null;
    if (req.body.device_id) {
      try { deviceKey = makeCustomerDeviceKey(req.body.device_id); }
      catch (_) { return res.status(400).json({success:false,message:'इस फोन की पहचान सत्यापित नहीं हो सकी।'}); }
    }

    if (!/^[6-9]\d{9}$/.test(submittedPhone)) {
      return res.status(400).json({
        success: false,
        message: "कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें।"
      });
    }

    if (
      !String(customer_name || "").trim() ||
      !String(address || "").trim() ||
      !/^\d{6}$/.test(String(pin_code || "").trim()) ||
      !Array.isArray(items) ||
      items.length === 0 ||
      !Number.isFinite(Number(total_amount)) ||
      Number(total_amount) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide customer name, full address, valid 6-digit PIN Code and order items."
      });
    }

    if (
      customer_lat === undefined ||
      customer_lng === undefined ||
      customer_lat === null ||
      customer_lng === null ||
      !Number.isFinite(Number(customer_lat)) ||
      !Number.isFinite(Number(customer_lng)) ||
      Number(customer_lat) < -90 ||
      Number(customer_lat) > 90 ||
      Number(customer_lng) < -180 ||
      Number(customer_lng) > 180
    ) {
      return res.status(400).json({
        success: false,
        code: "LOCATION_REQUIRED",
        message: "Please allow location access to check store availability."
      });
    }

    const settings = await getRationSetuSettings();

    if (
      settings.shop_lat === null ||
      settings.shop_lng === null ||
      settings.shop_lat === undefined ||
      settings.shop_lng === undefined ||
      !Number.isFinite(Number(settings.shop_lat)) ||
      !Number.isFinite(Number(settings.shop_lng))
    ) {
      return res.status(503).json({
        success: false,
        code: "STORE_LOCATION_NOT_SET",
        message: "Store location has not been configured by admin yet."
      });
    }

    // Existing delivery rates are preserved.
    const radiusKm = 15;
    const deliveryBaseCharge = 40;
    const additionalKmCharge = 5;
    const platformFee = 5;
    const weightSurchargePer5Kg = 10;

    const distanceKm = rationsetuDistanceKm(
      Number(settings.shop_lat),
      Number(settings.shop_lng),
      Number(customer_lat),
      Number(customer_lng)
    );

    if (distanceKm > radiusKm) {
      return res.status(403).json({
        success: false,
        code: "STORE_NOT_AVAILABLE",
        message: "Store not available. Delivery is available only within 15 KM.",
        distance_km: Number(distanceKm.toFixed(2)),
        radius_km: radiusKm
      });
    }

    const subtotal = Number(total_amount);
    const chargedDistanceKm = Math.max(1, Math.ceil(distanceKm));

    const deliveryCharge =
      deliveryBaseCharge + (chargedDistanceKm - 1) * additionalKmCharge;

    const totalWeightKg = items.reduce((sum, item) => {
      const unit = String(item.unit || "").trim().toLowerCase();
      const quantity = Number(item.qty);

      const isKgUnit = [
        "किलो",
        "किलोग्राम",
        "kg",
        "kgs",
        "kilogram",
        "kilograms"
      ].includes(unit);

      if (isKgUnit && Number.isFinite(quantity) && quantity > 0) {
        return sum + quantity;
      }

      return sum;
    }, 0);

    const weightSurcharge =
      totalWeightKg <= 5
        ? 0
        : Math.ceil((totalWeightKg - 5) / 5) * weightSurchargePer5Kg;

    const finalTotal =
      subtotal + deliveryCharge + weightSurcharge + platformFee;

const order = {
  customer_name: String(customer_name).trim(),
  mobile: submittedPhone,
  address: String(address).trim(),
  pin_code: String(pin_code).trim(),
  items,
  total_amount: finalTotal,
  item_subtotal: subtotal,
  delivery_charge: deliveryCharge,
  weight_surcharge: weightSurcharge,
  app_fee: platformFee,
  total_weight_kg: Number(totalWeightKg.toFixed(2)),
  customer_lat: Number(customer_lat),
  customer_lng: Number(customer_lng),
  device_key: deviceKey,
  delivery_distance_km: Number(distanceKm.toFixed(2)),
  payment_method: "COD",
  status: "Pending"
};

    const { data, error } = await supabase
      .from("orders")
      .insert(order)
      .select()
      .single();

    if (error) {
      return res.status(500).json({
        success: false,
        error: error.message
      });
    }

    try {
      const { data: activeShops, error: shopLookupError } = await supabase
        .from("rationsetu_business_shops").select("id").eq("is_active", true)
        .order("shop_number", { ascending: true });
      if (shopLookupError) throw shopLookupError;
      // Auto-assign only when exactly one active shop exists. With multiple shops,
      // Admin must explicitly choose the correct shop before delivery.
      if (activeShops?.length === 1) {
        const { error: linkError } = await supabase.from("rationsetu_business_order_links")
          .upsert({ order_id: data.id, shop_id: activeShops[0].id, assignment_source: "single_shop_auto" }, { onConflict: "order_id" });
        if (linkError) throw linkError;
      }
    } catch (linkError) { console.error("Business order link skipped:", linkError.message); }

    const customer_order_token = makeCustomerOrderToken(data.id);

    const { error: historyError } = await supabase
      .from("order_status_history")
      .insert({
        order_id: data.id,
        status: "Pending",
        note: "Order placed by customer",
        changed_by: "customer"
      });

    if (historyError) {
      console.error("Initial order history save failed:", historyError.message);
    }

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order: data,
      customer_order_token,
      delivery: {
        distance_km: Number(distanceKm.toFixed(2)),
        charged_distance_km: chargedDistanceKm,
        delivery_base_charge: deliveryBaseCharge,
        additional_km_charge: additionalKmCharge,
        delivery_charge: deliveryCharge,
        total_weight_kg: Number(totalWeightKg.toFixed(2)),
        weight_surcharge: weightSurcharge,
        platform_fee: platformFee,
        subtotal,
        payable_total: finalTotal
      }
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Order could not be placed."
    });
  }
}); 
// ================= CUSTOMER: DEVICE-BOUND ORDER HISTORY + SAVED ADDRESSES =================

function readCustomerDeviceKey(req, res) {
  try { return makeCustomerDeviceKey(req.headers['x-device-id']); }
  catch (_) { res.status(400).json({success:false,message:'फोन की पहचान उपलब्ध नहीं है।'}); return null; }
}

app.post('/api/device/claim-orders', async (req, res) => {
  try {
    const deviceKey = readCustomerDeviceKey(req, res);
    if (!deviceKey) return;
    const claims = Array.isArray(req.body.orders) ? req.body.orders.slice(0,200) : [];
    let linked = 0;
    for (const claim of claims) {
      const orderId = String(claim.id || '').trim();
      const token = String(claim.customer_order_token || '').trim();
      if (!orderId || !safeTokenEqual(token,makeCustomerOrderToken(orderId))) continue;
      const {data:existing,error:readError} = await supabase.from('orders')
        .select('id,device_key').eq('id',orderId).maybeSingle();
      if (readError || !existing) continue;
      if (existing.device_key && existing.device_key !== deviceKey) continue;
      if (!existing.device_key) {
        const {error:updateError} = await supabase.from('orders').update({device_key:deviceKey})
          .eq('id',orderId).is('device_key',null);
        if (!updateError) linked++;
      }
    }
    return res.json({success:true,linked});
  } catch (error) { return res.status(500).json({success:false,message:error.message}); }
});

app.get('/api/device/orders', async (req, res) => {
  try {
    const deviceKey = readCustomerDeviceKey(req, res);
    if (!deviceKey) return;
    const {data:orders,error} = await supabase.from('orders').select('*')
      .eq('device_key',deviceKey).order('created_at',{ascending:false});
    if (error) return res.status(500).json({success:false,message:error.message});
    const ids = (orders || []).map(order => order.id);
    let histories = [];
    if (ids.length) {
      const {data,error:historyError} = await supabase.from('order_status_history')
        .select('*').in('order_id',ids).order('created_at',{ascending:true});
      if (historyError) console.error('Device order history read error:',historyError.message);
      else histories = data || [];
    }
    const historyMap = new Map();
    for (const entry of histories) {
      const key = String(entry.order_id);
      historyMap.set(key,[...(historyMap.get(key) || []),entry]);
    }
    return res.json({success:true,orders:(orders || []).map(order => ({
      ...order,customer_order_token:makeCustomerOrderToken(order.id),
      history:historyMap.get(String(order.id)) || []
    }))});
  } catch (error) { return res.status(500).json({success:false,message:error.message}); }
});

app.get('/api/device/addresses', async (req, res) => {
  try {
    const deviceKey = readCustomerDeviceKey(req, res);
    if (!deviceKey) return;
    const {data,error} = await supabase.from('customer_device_addresses').select('*')
      .eq('device_key',deviceKey).order('created_at',{ascending:true});
    if (error) return res.status(500).json({success:false,message:error.message});
    return res.json({success:true,addresses:data || []});
  } catch (error) { return res.status(500).json({success:false,message:error.message}); }
});

app.post('/api/device/addresses', async (req, res) => {
  try {
    const deviceKey = readCustomerDeviceKey(req, res);
    if (!deviceKey) return;
    const address = String(req.body.address || '').trim();
    const pinCode = String(req.body.pin_code || '').trim();
    const label = String(req.body.label || 'सेव पता').trim().slice(0,60);
    const normalized = address.toLowerCase().replace(/\s+/g,' ');
    if (!address || !/^\d{6}$/.test(pinCode))
      return res.status(400).json({success:false,message:'पूरा पता और 6 अंकों का PIN जरूरी है।'});
    const addressKey = crypto.createHash('sha256').update(normalized + '|' + pinCode).digest('hex');
    const {data:existing,error:lookupError} = await supabase.from('customer_device_addresses')
      .select('*').eq('device_key',deviceKey).eq('address_key',addressKey).maybeSingle();
    if (lookupError) return res.status(500).json({success:false,message:lookupError.message});
    const latitude = Number(req.body.customer_lat), longitude = Number(req.body.customer_lng);
    const hasLocation = Number.isFinite(latitude) && latitude >= -90 && latitude <= 90 &&
      Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
    if (existing) {
      let saved = existing;
      if ((existing.customer_lat == null || existing.customer_lng == null) && hasLocation) {
        const {data:updated,error:updateError} = await supabase.from('customer_device_addresses')
          .update({customer_lat:latitude,customer_lng:longitude}).eq('id',existing.id).select().single();
        if (updateError) return res.status(500).json({success:false,message:updateError.message});
        saved = updated;
      }
      return res.json({success:true,already_saved:true,address:saved});
    }
    const payload = {device_key:deviceKey,address_key:addressKey,address,pin_code:pinCode,label,
      customer_lat:hasLocation?latitude:null,customer_lng:hasLocation?longitude:null};
    const {data,error} = await supabase.from('customer_device_addresses').insert(payload).select().single();
    if (error) {
      if (error.code === '23505') {
        const {data:duplicate} = await supabase.from('customer_device_addresses').select('*')
          .eq('device_key',deviceKey).eq('address_key',addressKey).maybeSingle();
        if (duplicate) return res.json({success:true,already_saved:true,address:duplicate});
      }
      return res.status(500).json({success:false,message:error.message});
    }
    return res.status(201).json({success:true,already_saved:false,address:data});
  } catch (error) { return res.status(500).json({success:false,message:error.message}); }
});

app.put('/api/device/addresses/:id', async (req, res) => {
  try {
    const deviceKey = readCustomerDeviceKey(req, res);
    if (!deviceKey) return;
    const address = String(req.body.address || '').trim();
    const pinCode = String(req.body.pin_code || '').trim();
    const label = String(req.body.label || 'सेव पता').trim().slice(0,60);
    if (!address || !/^\d{6}$/.test(pinCode)) {
      return res.status(400).json({success:false,message:'पूरा पता और 6 अंकों का PIN जरूरी है।'});
    }
    const normalized = address.toLowerCase().replace(/\s+/g,' ');
    const addressKey = crypto.createHash('sha256').update(normalized + '|' + pinCode).digest('hex');
    const {data:current,error:readError} = await supabase.from('customer_device_addresses')
      .select('*').eq('id',req.params.id).eq('device_key',deviceKey).maybeSingle();
    if (readError) return res.status(500).json({success:false,message:readError.message});
    if (!current) return res.status(404).json({success:false,message:'सेव पता नहीं मिला।'});
    const {data:duplicate,error:duplicateError} = await supabase.from('customer_device_addresses')
      .select('id').eq('device_key',deviceKey).eq('address_key',addressKey).neq('id',req.params.id).maybeSingle();
    if (duplicateError) return res.status(500).json({success:false,message:duplicateError.message});
    if (duplicate) return res.status(409).json({success:false,message:'यह पता पहले से सेव है।'});
    const latitude = Number(req.body.customer_lat), longitude = Number(req.body.customer_lng);
    const hasLocation = Number.isFinite(latitude) && latitude >= -90 && latitude <= 90 &&
      Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
    const addressChanged = current.address_key !== addressKey;
    const updates = {address_key:addressKey,address,pin_code:pinCode,label};
    if (hasLocation) {
      updates.customer_lat = latitude;
      updates.customer_lng = longitude;
    } else if (addressChanged) {
      updates.customer_lat = null;
      updates.customer_lng = null;
    }
    const {data,error} = await supabase.from('customer_device_addresses')
      .update(updates).eq('id',req.params.id).eq('device_key',deviceKey).select('*').single();
    if (error) {
      if (error.code === '23505') return res.status(409).json({success:false,message:'यह पता पहले से सेव है।'});
      return res.status(500).json({success:false,message:error.message});
    }
    return res.json({success:true,address:data});
  } catch (error) { return res.status(500).json({success:false,message:error.message}); }
});


app.delete('/api/device/addresses/:id', async (req, res) => {
  try {
    const deviceKey = readCustomerDeviceKey(req, res);
    if (!deviceKey) return;
    const addressId = String(req.params.id || '').trim();
    if (!addressId) return res.status(400).json({success:false,message:'पते की पहचान जरूरी है।'});
    const {data:existing,error:readError} = await supabase.from('customer_device_addresses')
      .select('id,device_key').eq('id',addressId).eq('device_key',deviceKey).maybeSingle();
    if (readError) return res.status(500).json({success:false,message:readError.message});
    if (!existing) return res.status(404).json({success:false,message:'सेव पता नहीं मिला।'});
    const {error:deleteError} = await supabase.from('customer_device_addresses')
      .delete().eq('id',addressId).eq('device_key',deviceKey);
    if (deleteError) return res.status(500).json({success:false,message:deleteError.message});
    return res.json({success:true,deleted_id:addressId});
  } catch (error) { return res.status(500).json({success:false,message:error.message}); }
});

 // ================= CUSTOMER: VIEW ONE SAVED ORDER STATUS =================

app.get(
  "/api/orders/:id/status",
  requireCustomerOrderAccess,
  async (req, res) => {
    try {
      const { data: order, error } = await supabase
        .from("orders")
        .select("*")
        .eq("id", req.params.id)
        .maybeSingle();

      if (error) {
        return res.status(500).json({
          success: false,
          message: error.message
        });
      }

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found"
        });
      }

      const { data: history, error: historyError } = await supabase
        .from("order_status_history")
        .select("*")
        .eq("order_id", order.id)
        .order("created_at", { ascending: true });

      if (historyError) {
        console.error("Order history read failed:", historyError.message);
      }

      return res.json({
        success: true,
        order,
        history: history || []
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// ================= CUSTOMER: CANCEL OWN ORDER =================
// Cancellation reason is optional. If provided, it is saved for admin.

app.patch(
  "/api/orders/:id/cancel",

  requireCustomerOrderAccess,
  async (req, res) => {
    try {
      const { data: existing, error: findError } = await supabase
        .from("orders")
        .select("*")
        .eq("id", req.params.id)
        .maybeSingle();

      if (findError) {
        return res.status(500).json({
          success: false,
          message: findError.message
        });
      }

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Order not found"
        });
      }

      if (existing.status === "Delivered") {
        return res.status(409).json({
          success: false,
          message: "Delivered orders cannot be cancelled."
        });
      }

      if (existing.status === "Cancelled") {
        return res.json({
          success: true,
          message: "This order is already cancelled.",
          order: existing
        });
      }

      const reason = String(req.body?.reason || "")
        .trim()
        .slice(0, 1000);
if (!reason) {
  return res.status(400).json({
    success: false,
    code: "CANCELLATION_REASON_REQUIRED",
    message: "कृपया ऑर्डर कैंसिल करने का कारण लिखें।"
  });
        }
      const { data: updated, error: updateError } = await supabase
        .from("orders")
        .update({
          status: "Cancelled",
         cancellation_reason: reason  
        })
        .eq("id", req.params.id)
        .neq("status", "Delivered")
        .select()
        .maybeSingle();

      if (updateError) {
        return res.status(500).json({
          success: false,
          message: updateError.message
        });
      }

      if (!updated) {
        return res.status(409).json({
          success: false,
          message: "This order can no longer be cancelled."
        });
      }

      const historyNote = reason
        ? "Order cancelled by customer: " + reason
        : "Order cancelled by customer";

      const { error: historyError } = await supabase
        .from("order_status_history")
        .insert({
          order_id: updated.id,
          status: "Cancelled",
          note: historyNote,
          changed_by: "customer"
        });

      if (historyError) {
        console.error(
          "Customer cancellation history save failed:",
          historyError.message
        );
      }

      return res.json({
        success: true,
        message: "Order cancelled successfully",
        order: updated
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// ================= ADMIN: LOGIN =================
// Existing Admin ID/password login remains unchanged.

app.post("/api/admin/login", (req, res) => {
  const { admin_id, password } = req.body;

  if (
    !admin_id ||
    !password ||
    admin_id !== process.env.ADMIN_ID ||
    password !== process.env.ADMIN_PASSWORD
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid Admin ID or Password"
    });
  }

  const token = crypto.randomBytes(32).toString("hex");
  adminSessions.add(token);

  res.json({
    success: true,
    message: "Admin login successful",
    token
  });
});

// ================= ADMIN: VIEW ORDERS =================

app.get("/api/admin/orders", requireAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return res.status(500).json({
        success: false,
        error: error.message
      });
    }

    res.json({
      success: true,
      orders: data
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================= ADMIN: UPDATE ORDER STATUS + HISTORY =================

app.patch("/api/admin/orders/:id", requireAdmin, async (req, res) => {
  try {
    const allowedStatuses = [
      "Pending",
      "Accepted",
      "Preparing",
      "Out for Delivery",
      "Delivered",
      "Cancelled"
    ];

    const { status } = req.body;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status"
      });
    }

    const { data: previousOrder, error: previousOrderError } = await supabase
      .from("orders").select("*").eq("id", req.params.id).maybeSingle();
    if (previousOrderError) return res.status(500).json({ success: false, message: previousOrderError.message });
    if (!previousOrder) return res.status(404).json({ success: false, message: "Order not found" });
    if (previousOrder.status === "Delivered" && status === "Cancelled") {
      return res.status(409).json({ success: false, message: "डिलीवर ऑर्डर को सीधे रद्द नहीं किया जा सकता; रिटर्न/रिफंड का अलग समायोजन दर्ज करें।" });
    }
    if (previousOrder.status === "Cancelled" && status !== "Cancelled") {
      return res.status(409).json({ success: false, message: "रद्द ऑर्डर को दोबारा चालू नहीं किया जा सकता।" });
    }

    let deliveryShopLink = null;
    if (status === "Delivered" && previousOrder.status !== "Delivered" && previousOrder.status !== "Cancelled") {
      const { data: link, error: linkError } = await supabase.from("rationsetu_business_order_links")
        .select("shop_id,assignment_source").eq("order_id", req.params.id).maybeSingle();
      if (linkError) return res.status(500).json({ success: false, message: linkError.message });
      if (!link || !["manual", "single_shop_auto"].includes(link.assignment_source)) {
        return res.status(409).json({ success: false, code: "SHOP_ASSIGNMENT_REQUIRED", message: "पहले इस ऑर्डर को सही दुकान से जोड़ें, फिर डिलीवर करें।" });
      }
      const { data: activeShop, error: activeShopError } = await supabase.from("rationsetu_business_shops")
        .select("id").eq("id", link.shop_id).eq("is_active", true).maybeSingle();
      if (activeShopError) return res.status(500).json({ success: false, message: activeShopError.message });
      if (!activeShop) return res.status(409).json({ success: false, code: "SHOP_INACTIVE", message: "इस ऑर्डर की दुकान बंद है; पहले सक्रिय दुकान चुनें।" });
      deliveryShopLink = link;
    }

    const { data, error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) {
      return res.status(500).json({
        success: false,
        error: error.message
      });
    }

    let businessLedgerSaved = null;
    if (status === "Delivered" && previousOrder.status !== "Delivered" && previousOrder.status !== "Cancelled") {
      try {
        const shopId = deliveryShopLink?.shop_id;
        const rows = [];
        const goods = Number(data.item_subtotal || 0);
        const delivery = Number(data.delivery_charge || 0);
        const weightSurcharge = Number(data.weight_surcharge || 0);
        const deliveryTotal = Number((delivery + weightSurcharge).toFixed(2));
        const appFee = Number(data.app_fee || 0);
        const shopkeeperShare = Number((goods * 0.97).toFixed(2));
        const deliveryPersonShare = Number((deliveryTotal * 0.90).toFixed(2));
        if (goods > 0) rows.push({shop_id:shopId,entry_type:"shop_sale",gross_amount:goods,shopkeeper_amount:shopkeeperShare,platform_amount:Number((goods-shopkeeperShare).toFixed(2)),delivery_person_amount:0,delivery_platform_amount:0,source_order_id:data.id,note:"Automatic 97/3 sale split for delivered order"});
        if (deliveryTotal > 0) rows.push({shop_id:shopId,entry_type:"delivery",gross_amount:deliveryTotal,weight_surcharge_amount:weightSurcharge,shopkeeper_amount:0,platform_amount:0,delivery_person_amount:deliveryPersonShare,delivery_platform_amount:Number((deliveryTotal-deliveryPersonShare).toFixed(2)),source_order_id:data.id,note:"Delivery charge plus weight surcharge; 90/10 split"});
        if (appFee > 0) rows.push({shop_id:shopId,entry_type:"app_fee",gross_amount:appFee,app_fee_amount:appFee,shopkeeper_amount:0,platform_amount:0,delivery_person_amount:0,delivery_platform_amount:0,source_order_id:data.id,note:"Customer app/platform fee; recorded separately from shop commission"});
        if (rows.length) {
          const {error: ledgerError}=await supabase.from("rationsetu_business_entries").upsert(rows,{onConflict:"source_order_id,entry_type",ignoreDuplicates:true});
          if(ledgerError) throw ledgerError;
        }
        businessLedgerSaved = true;
      } catch(ledgerError) {
        businessLedgerSaved=false;
        console.error("Automatic business ledger failed:",ledgerError.message);
        // Do not leave an order marked Delivered if its financial ledger failed.
        const {error:rollbackError}=await supabase.from("orders")
          .update({status:previousOrder.status}).eq("id",data.id).eq("status","Delivered");
        if(rollbackError) console.error("Order status rollback failed:",rollbackError.message);
        return res.status(500).json({
          success:false,
          code:"BUSINESS_LEDGER_SAVE_FAILED",
          message:"हिसाब सेव नहीं हुआ, इसलिए ऑर्डर का डिलीवर स्टेटस वापस रखा गया। कृपया हिसाब की SQL migration जाँचें।"
        });
      }
    }

    const { error: historyError } = await supabase
      .from("order_status_history")
      .insert({
        order_id: data.id,
        status: status,
        note: "Order status updated by admin",
        changed_by: "admin"
      });

    if (historyError) {
      console.error("Order history save failed:", historyError.message);
    }

    res.json({
      success: true,
      order: data,
      history_saved: !historyError,
      business_ledger_saved: businessLedgerSaved
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================= ADMIN: UPLOAD PRODUCT IMAGE =================

app.post(
  "/api/admin/products/upload-image",
  requireAdmin,
  express.raw({
    type: "multipart/form-data",
    limit: "6mb"
  }),
  async (req, res) => {
    try {
      const contentType = req.headers["content-type"] || "";
      const match = contentType.match(
        /boundary=(?:"([^"]+)"|([^;]+))/i
      );
      const boundaryValue = match && (match[1] || match[2]);

      if (!boundaryValue || !Buffer.isBuffer(req.body)) {
        return res.status(400).json({
          success: false,
          message: "Product image file is required"
        });
      }

      const body = req.body;
      const boundary = Buffer.from("--" + boundaryValue.trim());
      const separator = Buffer.from("\r\n\r\n");
      const nextBoundary = Buffer.from(
        "\r\n--" + boundaryValue.trim()
      );

      let fileBuffer = null;
      let mimeType = "";
      let position = body.indexOf(boundary);

      while (position !== -1) {
        const headersStart = position + boundary.length + 2;
        const headersEnd = body.indexOf(separator, headersStart);

        if (headersEnd === -1) break;

        const headers = body
          .subarray(headersStart, headersEnd)
          .toString("utf8");

        const dataStart = headersEnd + separator.length;
        const dataEnd = body.indexOf(nextBoundary, dataStart);

        if (dataEnd === -1) break;

        if (/content-disposition:[^\r\n]*name="file"/i.test(headers)) {
          const typeMatch = headers.match(
            /content-type:\s*([^\r\n]+)/i
          );

          mimeType = typeMatch
            ? typeMatch[1].trim().toLowerCase()
            : "";

          fileBuffer = body.subarray(dataStart, dataEnd);
          break;
        }

        position = body.indexOf(boundary, dataEnd + 2);
      }

      const allowedTypes = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp"
      };

      if (
        !fileBuffer ||
        fileBuffer.length === 0 ||
        !allowedTypes[mimeType]
      ) {
        return res.status(400).json({
          success: false,
          message: "Please upload JPG, PNG or WEBP image"
        });
      }

      const bucket =
        process.env.SUPABASE_PRODUCT_IMAGES_BUCKET ||
        "product-images";

      const filePath =
        `products/${Date.now()}-${crypto.randomBytes(8).toString("hex")}.${allowedTypes[mimeType]}`;

      const { error } = await supabase.storage
        .from(bucket)
        .upload(filePath, fileBuffer, {
          contentType: mimeType,
          upsert: false
        });

      if (error) {
        return res.status(500).json({
          success: false,
          message: error.message
        });
      }

      const { data } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      return res.status(201).json({
        success: true,
        image_url: data.publicUrl,
        url: data.publicUrl
      });

    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message || "Image upload failed"
      });
    }
  }
); 
 // ================= ADMIN: VIEW ALL PRODUCTS =================

app.get("/api/admin/products", requireAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("name");

    if (error) {
      return res.status(500).json({
        success: false,
        error: error.message
      });
    }

    res.json({
      success: true,
      products: data
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================= ADMIN: ADD PRODUCT =================

app.post("/api/admin/products", requireAdmin, async (req, res) => {
  try {
    const { name, price, stock, category, image_url } = req.body;

    if (
      !name ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid product name, price and stock required"
      });
    }

    const { data, error } = await supabase
      .from("products")
      .insert({
        name,
        price: Number(price),
        stock: Number(stock),
        category: category || null,
        image_url: image_url || null,
        is_active: true
      })
      .select()
      .single();

    if (error) {
      return res.status(500).json({
        success: false,
        error: error.message
      });
    }

    res.status(201).json({
      success: true,
      product: data
    });
  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================= ADMIN: UPDATE PRODUCT =================

   app.patch("/api/admin/products/:id", requireAdmin, async (req, res) => {
  try {
    const allowedFields = [
      "name",
      "price",
      "stock",
      "category",
      "image_url",
      "is_active"
    ];

    const updates = {};

    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid product updates provided"
      });
    }

    if (
      "price" in updates &&
      (!Number.isFinite(Number(updates.price)) ||
        Number(updates.price) < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price"
      });
    }

    if (
      "stock" in updates &&
      (!Number.isInteger(Number(updates.stock)) ||
        Number(updates.stock) < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid stock"
      });
    }

    const { data, error } = await supabase
      .from("products")
      .update(updates)
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) {
      return res.status(500).json({
        success: false,
        error: error.message
      });
    }

    res.json({
      success: true,
      product: data
    });
  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================= ADMIN: VIEW ALL OFFERS =================

app.get("/api/admin/offers", requireAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("rationsetu_offers")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }

    return res.json({
      success: true,
      offers: data || []
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================= ADMIN: CREATE OFFER =================

app.post("/api/admin/offers", requireAdmin, async (req, res) => {
  try {
    const title = String(req.body?.title || "").trim();

    if (!title) {
      return res.status(400).json({
        success: false,
        message: "Offer title is required"
      });
    }

    const offer = {
      title: title.slice(0, 200),
      description: String(req.body?.description || "").trim(),
      image_url: String(req.body?.image_url || "").trim(),
      is_active:
        req.body?.is_active === undefined
          ? true
          : Boolean(req.body.is_active),
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from("rationsetu_offers")
      .insert(offer)
      .select()
      .single();

    if (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }

    return res.status(201).json({
      success: true,
      offer: data
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================= ADMIN: EDIT / ACTIVATE / DEACTIVATE OFFER =================

app.patch("/api/admin/offers/:id", requireAdmin, async (req, res) => {
  try {
    const allowedFields = [
      "title",
      "description",
      "image_url",
      "is_active"
    ];

    const updates = {};

    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid offer updates provided"
      });
    }

    if ("title" in updates) {
      updates.title = String(updates.title).trim();

      if (!updates.title) {
        return res.status(400).json({
          success: false,
          message: "Offer title cannot be empty"
        });
      }

      updates.title = updates.title.slice(0, 200);
    }

    if ("description" in updates) {
      updates.description = String(updates.description || "").trim();
    }

    if ("image_url" in updates) {
      updates.image_url = String(updates.image_url || "").trim();
    }

    if ("is_active" in updates) {
      if (typeof updates.is_active !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "is_active must be true or false"
        });
      }
    }

    updates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from("rationsetu_offers")
      .update(updates)
      .eq("id", req.params.id)
      .select()
      .maybeSingle();

    if (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Offer not found"
      });
    }

    return res.json({
      success: true,
      offer: data
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================= ADMIN: DELETE OFFER =================

app.delete("/api/admin/offers/:id", requireAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("rationsetu_offers")
      .delete()
      .eq("id", req.params.id)
      .select()
      .maybeSingle();

    if (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Offer not found"
      });
    }

    return res.json({
      success: true,
      message: "Offer deleted successfully"
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================= ADMIN: UPLOAD OFFER IMAGE =================

app.post(
  "/api/admin/offers/upload-image",
  requireAdmin,
  express.raw({
    type: "multipart/form-data",
    limit: "6mb"
  }),
  async (req, res) => {
    try {
      const contentType = req.headers["content-type"] || "";
      const match = contentType.match(
        /boundary=(?:"([^"]+)"|([^;]+))/i
      );
      const boundaryValue = match && (match[1] || match[2]);

      if (!boundaryValue || !Buffer.isBuffer(req.body)) {
        return res.status(400).json({
          success: false,
          message: "Offer image file is required"
        });
      }

      const body = req.body;
      const boundary = Buffer.from("--" + boundaryValue.trim());
      const separator = Buffer.from("\r\n\r\n");
      const nextBoundary = Buffer.from(
        "\r\n--" + boundaryValue.trim()
      );

      let fileBuffer = null;
      let mimeType = "";
      let position = body.indexOf(boundary);

      while (position !== -1) {
        const headersStart = position + boundary.length + 2;
        const headersEnd = body.indexOf(separator, headersStart);

        if (headersEnd === -1) break;

        const headers = body
          .subarray(headersStart, headersEnd)
          .toString("utf8");

        const dataStart = headersEnd + separator.length;
        const dataEnd = body.indexOf(nextBoundary, dataStart);

        if (dataEnd === -1) break;

        if (/content-disposition:[^\r\n]*name="file"/i.test(headers)) {
          const typeMatch = headers.match(
            /content-type:\s*([^\r\n]+)/i
          );

          mimeType = typeMatch
            ? typeMatch[1].trim().toLowerCase()
            : "";

          fileBuffer = body.subarray(dataStart, dataEnd);
          break;
        }

        position = body.indexOf(boundary, dataEnd + 2);
      }

      const allowedTypes = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp"
      };

      if (
        !fileBuffer ||
        fileBuffer.length === 0 ||
        !allowedTypes[mimeType]
      ) {
        return res.status(400).json({
          success: false,
          message: "Please upload JPG, PNG or WEBP image"
        });
      }

      const bucket =
        process.env.SUPABASE_PRODUCT_IMAGES_BUCKET ||
        "product-images";

      const filePath =
        `offers/${Date.now()}-${crypto.randomBytes(8).toString("hex")}.${allowedTypes[mimeType]}`;

      const { error } = await supabase.storage
        .from(bucket)
        .upload(filePath, fileBuffer, {
          contentType: mimeType,
          upsert: false
        });

      if (error) {
        return res.status(500).json({
          success: false,
          message: error.message
        });
      }

      const { data } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      return res.status(201).json({
        success: true,
        image_url: data.publicUrl,
        url: data.publicUrl
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message || "Offer image upload failed"
      });
    }
  }
);

// ================= PUBLIC APP CONFIG =================

app.get("/api/config", async (req, res) => {
  try {
    const settings = await getRationSetuSettings();

    res.json({
      success: true,
      shop_address: settings.shop_address,
      support_phone: settings.support_phone,
      radius_km: settings.radius_km,
      delivery_base_charge: 40,
      delivery_additional_km_charge: 5,
      platform_fee: 5,
      weight_surcharge_per_5kg: 10,
      shop_location_ready:
        settings.shop_lat !== null &&
        settings.shop_lng !== null &&
        settings.shop_lat !== undefined &&
        settings.shop_lng !== undefined &&
        Number.isFinite(Number(settings.shop_lat)) &&
        Number.isFinite(Number(settings.shop_lng))
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================= ADMIN: SAVE SHOP LOCATION & SETTINGS =================

app.post("/api/admin/config", requireAdmin, async (req, res) => {
  try {
    const {
      shop_lat,
      shop_lng,
      support_phone,
      shop_address
    } = req.body;

    if (
      shop_lat === undefined ||
      shop_lng === undefined ||
      shop_lat === null ||
      shop_lng === null ||
      !Number.isFinite(Number(shop_lat)) ||
      !Number.isFinite(Number(shop_lng)) ||
      Number(shop_lat) < -90 ||
      Number(shop_lat) > 90 ||
      Number(shop_lng) < -180 ||
      Number(shop_lng) > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid shop GPS coordinates are required"
      });
    }

    const previous = await getRationSetuSettings();

    const {
      rate_per_km,
      fixed_extra_fee,
      delivery_person_share,
      rationsetu_share,
      ...previousSettings
    } = previous;

    const settings = {
      ...previousSettings,
      shop_lat: Number(shop_lat),
      shop_lng: Number(shop_lng),
      shop_address: shop_address || previous.shop_address,
      support_phone:
        support_phone !== undefined
          ? String(support_phone).trim()
          : previous.support_phone,
      radius_km: 15,
      delivery_base_charge: 40,
      delivery_additional_km_charge: 5,
      platform_fee: 5,
      weight_surcharge_per_5kg: 10
    };

    const bucket =
      process.env.SUPABASE_PRODUCT_IMAGES_BUCKET ||
      "product-images";

    const { error } = await supabase.storage
      .from(bucket)
      .upload(
        RATIONSETU_SETTINGS_FILE,
        Buffer.from(JSON.stringify(settings, null, 2)),
        {
          contentType: "application/json",
          upsert: true
        }
      );

    if (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }

    res.json({
      success: true,
      message: "Shop location and settings saved",
      settings
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================= APP PRESENCE / HEARTBEAT =================

const presenceClients = new Map();

app.post("/api/presence/heartbeat", (req, res) => {
  const clientId =
    typeof req.body?.client_id === "string"
      ? req.body.client_id.trim()
      : "";

  if (!clientId || clientId.length > 200) {
    return res.status(400).json({
      success: false,
      online: false,
      message: "Valid client_id is required"
    });
  }

  const now = Date.now();
  presenceClients.set(clientId, now);

  for (const [id, lastSeen] of presenceClients.entries()) {
    if (now - lastSeen > 90 * 1000) {
      presenceClients.delete(id);
    }
  }

  return res.json({
    success: true,
    online: true
  });
});

// ================= ADMIN: SERVER-BACKED SHOP MANAGEMENT =================

app.get("/api/admin/shops", requireAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("rationsetu_shops")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) return res.status(500).json({ success: false, message: error.message });
    return res.json({ success: true, shops: data || [] });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

app.post("/api/admin/shops", requireAdmin, async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const address = String(req.body?.address || "").trim();
    if (!name || name.length > 120 || address.length > 500) {
      return res.status(400).json({ success: false, message: "दुकान का सही नाम और अधिकतम 500 अक्षरों का पता दें।" });
    }
    const { data, error } = await supabase
      .from("rationsetu_shops")
      .insert({ name, address })
      .select("*")
      .single();
    if (error) {
      if (error.code === "23505") return res.status(409).json({ success: false, message: "यह दुकान पहले से मौजूद है।" });
      return res.status(500).json({ success: false, message: error.message });
    }
    return res.status(201).json({ success: true, shop: data, message: "दुकान सर्वर पर सेव हो गई।" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

app.delete("/api/admin/shops/:id", requireAdmin, async (req, res) => {
  try {
    const [{ count: orderCount, error: orderError }, { count: paymentCount, error: paymentError }] = await Promise.all([
      supabase.from("orders").select("id", { count: "exact", head: true }).eq("shop_id", req.params.id),
      supabase.from("rationsetu_shop_payments").select("id", { count: "exact", head: true }).eq("shop_id", req.params.id)
    ]);
    if (orderError) return res.status(500).json({ success: false, message: orderError.message });
    if (paymentError) return res.status(500).json({ success: false, message: paymentError.message });
    if ((orderCount || 0) > 0 || (paymentCount || 0) > 0) {
      return res.status(409).json({ success: false, message: "इस दुकान से ऑर्डर या भुगतान जुड़ा है; हिसाब सुरक्षित रखने के लिए इसे हटाया नहीं जा सकता।" });
    }
    const { data, error } = await supabase
      .from("rationsetu_shops")
      .delete()
      .eq("id", req.params.id)
      .select("id")
      .maybeSingle();
    if (error) return res.status(500).json({ success: false, message: error.message });
    if (!data) return res.status(404).json({ success: false, message: "दुकान नहीं मिली।" });
    return res.json({ success: true, message: "दुकान हटा दी गई।" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// ================= ADMIN: ACCOUNTING SHOP ASSIGNMENT + PAYMENTS =================

// Assign one order to a shop. This is admin-only; no customer app change is required.
app.patch("/api/admin/orders/:id/shop", requireAdmin, async (req, res) => {
  try {
    const shopId = String(req.body?.shop_id || "").trim();
    if (!shopId) {
      return res.status(400).json({ success: false, message: "दुकान चुनना जरूरी है।" });
    }
    const { data: shop, error: shopError } = await supabase
      .from("rationsetu_shops").select("id").eq("id", shopId).maybeSingle();
    if (shopError) return res.status(500).json({ success: false, message: shopError.message });
    if (!shop) return res.status(404).json({ success: false, message: "दुकान नहीं मिली।" });

    const { data, error } = await supabase
      .from("orders").update({ shop_id: shopId }).eq("id", req.params.id)
      .select("*").single();
    if (error) return res.status(500).json({ success: false, message: error.message });
    return res.json({ success: true, order: data, message: "ऑर्डर दुकान से जोड़ दिया गया।" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

app.get("/api/admin/shop-payments", requireAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("rationsetu_shop_payments").select("*")
      .order("paid_at", { ascending: false });
    if (error) return res.status(500).json({ success: false, message: error.message });
    return res.json({ success: true, payments: data || [] });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

app.post("/api/admin/shop-payments", requireAdmin, async (req, res) => {
  try {
    const shopId = String(req.body?.shop_id || "").trim();
    const amount = Number(req.body?.amount);
    const note = String(req.body?.note || "").trim().slice(0, 500);
    if (!shopId || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ success: false, message: "दुकान और सही भुगतान राशि भरें।" });
    }
    const { data: shop, error: shopError } = await supabase
      .from("rationsetu_shops").select("id").eq("id", shopId).maybeSingle();
    if (shopError) return res.status(500).json({ success: false, message: shopError.message });
    if (!shop) return res.status(404).json({ success: false, message: "दुकान नहीं मिली।" });

    const { data, error } = await supabase
      .from("rationsetu_shop_payments")
      .insert({ shop_id: shopId, amount: Number(amount.toFixed(2)), note })
      .select("*").single();
    if (error) return res.status(500).json({ success: false, message: error.message });
    return res.status(201).json({ success: true, payment: data, message: "भुगतान सर्वर पर दर्ज हो गया।" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});


// ================= SEPARATE BUSINESS PANEL (CUSTOMER DATA IS NOT USED) =================
// These routes only access rationsetu_business_* tables. They never read or write
// customer products, customer prices, orders, or customer bills.

app.get("/api/admin/business/summary", requireAdmin, async (req, res) => {
  try {
    const [{data:shops,error:shopsError},{data:entries,error:entriesError},{data:settlements,error:settlementsError},{data:orderLinks,error:linksError}]=await Promise.all([
      supabase.from("rationsetu_business_shops").select("*").order("shop_number",{ascending:true}),
      supabase.from("rationsetu_business_entries").select("*").order("entry_date",{ascending:false}),
      supabase.from("rationsetu_business_settlements").select("*").order("entry_date",{ascending:false}),
      supabase.from("rationsetu_business_order_links").select("*")
    ]);
    if(shopsError)throw shopsError;if(entriesError)throw entriesError;if(settlementsError)throw settlementsError;if(linksError)throw linksError;
    const shopTotals={};
    for(const shop of shops||[])shopTotals[shop.id]={shopGross:0,shopkeeper:0,platform:0,platformPaid:0,platformOutstanding:0,platformAdvance:0,appFee:0,deliveryGross:0,deliveryPerson:0,deliveryPlatform:0};
    const totals={shopGross:0,shopkeeper:0,platform:0,platformPaid:0,platformOutstanding:0,platformAdvance:0,appFee:0,deliveryGross:0,deliveryPerson:0,deliveryPlatform:0};
    for(const e of entries||[]){
      const b=shopTotals[e.shop_id];if(!b)continue;
      if(e.entry_type==="delivery"){b.deliveryGross+=Number(e.gross_amount||0);b.deliveryPerson+=Number(e.delivery_person_amount||0);b.deliveryPlatform+=Number(e.delivery_platform_amount||0);}
      else if(e.entry_type==="app_fee"){b.appFee+=Number(e.app_fee_amount??e.gross_amount??0);}
      else if(e.entry_type==="shop_sale"){b.shopGross+=Number(e.gross_amount||0);b.shopkeeper+=Number(e.shopkeeper_amount||0);b.platform+=Number(e.platform_amount||0);}
    }
    for(const p of settlements||[])if(shopTotals[p.shop_id])shopTotals[p.shop_id].platformPaid+=Number(p.amount||0);
    for(const b of Object.values(shopTotals)){
      b.platformOutstanding=Math.max(0,Number((b.platform-b.platformPaid).toFixed(2)));
      b.platformAdvance=Math.max(0,Number((b.platformPaid-b.platform).toFixed(2)));
      for(const k of Object.keys(totals))totals[k]+=b[k];
    }
    return res.json({success:true,shops:shops||[],entries:entries||[],settlements:settlements||[],orderLinks:orderLinks||[],totals,shopTotals,activeCount:(shops||[]).filter(s=>s.is_active).length,inactiveCount:(shops||[]).filter(s=>!s.is_active).length});
  }catch(error){return res.status(500).json({success:false,message:error.message});}
});

// Unlimited shop creation; next shop number is generated from the current maximum.
app.post("/api/admin/business/shops", requireAdmin, async (req,res)=>{
  try{
    const name=String(req.body?.name||"").trim().slice(0,120),address=String(req.body?.address||"").trim().slice(0,300);
    if(!name)return res.status(400).json({success:false,message:"दुकान का नाम जरूरी है।"});
    const {data:last,error:lastError}=await supabase.from("rationsetu_business_shops").select("shop_number").order("shop_number",{ascending:false}).limit(1).maybeSingle();
    if(lastError)throw lastError;
    const shop_number=Number(last?.shop_number||0)+1;
    const {data,error}=await supabase.from("rationsetu_business_shops").insert({shop_number,name,address,is_active:true}).select().single();
    if(error)throw error;return res.status(201).json({success:true,shop:data});
  }catch(error){return res.status(500).json({success:false,message:error.message});}
});

app.patch("/api/admin/business/orders/:id/shop", requireAdmin, async(req,res)=>{
  try{
    const shop_id=String(req.body?.shop_id||"").trim();if(!shop_id)return res.status(400).json({success:false,message:"दुकान चुनना जरूरी है।"});
    const {data:shop,error:shopError}=await supabase.from("rationsetu_business_shops").select("id,is_active").eq("id",shop_id).maybeSingle();
    if(shopError)throw shopError;if(!shop||!shop.is_active)return res.status(400).json({success:false,message:"सक्रिय दुकान चुनें।"});
    const {data,error}=await supabase.from("rationsetu_business_order_links").upsert({order_id:req.params.id,shop_id,assignment_source:"manual"},{onConflict:"order_id"}).select().single();
    if(error)throw error;
    // If this is a historical delivered order, move its existing ledger rows with
    // the verified shop assignment; do not change order totals or customer billing.
    const {error:ledgerMoveError}=await supabase.from("rationsetu_business_entries")
      .update({shop_id}).eq("source_order_id",req.params.id);
    if(ledgerMoveError)throw ledgerMoveError;
    const {data:order,error:orderError}=await supabase.from("orders").select("*").eq("id",req.params.id).maybeSingle();
    if(orderError)throw orderError;
    if(order?.status==="Delivered"){
      const goods=Number(order.item_subtotal||0),delivery=Number(order.delivery_charge||0),weight=Number(order.weight_surcharge||0),appFee=Number(order.app_fee||0);
      const deliveryTotal=Number((delivery+weight).toFixed(2)),shopkeeperShare=Number((goods*.97).toFixed(2)),deliveryPersonShare=Number((deliveryTotal*.90).toFixed(2));
      const rows=[];
      if(goods>0)rows.push({shop_id,entry_type:"shop_sale",gross_amount:goods,shopkeeper_amount:shopkeeperShare,platform_amount:Number((goods-shopkeeperShare).toFixed(2)),source_order_id:order.id,note:"Rebuilt/verified historical delivered order ledger"});
      if(deliveryTotal>0)rows.push({shop_id,entry_type:"delivery",gross_amount:deliveryTotal,weight_surcharge_amount:weight,delivery_person_amount:deliveryPersonShare,delivery_platform_amount:Number((deliveryTotal-deliveryPersonShare).toFixed(2)),source_order_id:order.id,note:"Rebuilt/verified delivery plus weight surcharge ledger"});
      if(appFee>0)rows.push({shop_id,entry_type:"app_fee",gross_amount:appFee,app_fee_amount:appFee,source_order_id:order.id,note:"Rebuilt/verified customer app fee"});
      if(rows.length){const {error:rebuildError}=await supabase.from("rationsetu_business_entries").upsert(rows,{onConflict:"source_order_id,entry_type",ignoreDuplicates:true});if(rebuildError)throw rebuildError;}
    }
    return res.json({success:true,link:data});
  }catch(error){return res.status(500).json({success:false,message:error.message});}
});

app.post("/api/admin/business/settlements", requireAdmin, async(req,res)=>{
  try{
    const shop_id=String(req.body?.shop_id||"").trim(),amount=Number(req.body?.amount),note=String(req.body?.note||"").trim().slice(0,500);
    if(!shop_id||!Number.isFinite(amount)||amount<=0)return res.status(400).json({success:false,message:"दुकान और सही भुगतान राशि जरूरी है।"});
    const [{data:shop,error:shopError},{data:entries,error:entriesError},{data:payments,error:paymentsError}]=await Promise.all([
      supabase.from("rationsetu_business_shops").select("id").eq("id",shop_id).maybeSingle(),
      supabase.from("rationsetu_business_entries").select("platform_amount").eq("shop_id",shop_id).eq("entry_type","shop_sale"),
      supabase.from("rationsetu_business_settlements").select("amount").eq("shop_id",shop_id)
    ]);
    if(shopError)throw shopError;if(entriesError)throw entriesError;if(paymentsError)throw paymentsError;
    if(!shop)return res.status(404).json({success:false,message:"दुकान नहीं मिली।"});
    const due=Number((entries||[]).reduce((sum,row)=>sum+Number(row.platform_amount||0),0).toFixed(2));
    const paid=Number((payments||[]).reduce((sum,row)=>sum+Number(row.amount||0),0).toFixed(2));
    const outstanding=Math.max(0,Number((due-paid).toFixed(2)));
    if(amount>outstanding+0.001)return res.status(409).json({success:false,message:`यह भुगतान बाकी कमीशन से ज्यादा है। अभी बाकी ₹${outstanding.toFixed(2)} है।`});
    const {data,error}=await supabase.from("rationsetu_business_settlements").insert({shop_id,amount:Number(amount.toFixed(2)),note}).select().single();
    if(error)throw error;return res.status(201).json({success:true,settlement:data});
  }catch(error){return res.status(500).json({success:false,message:error.message});}
});

app.get("/api/admin/business/rates", requireAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("rationsetu_business_rate_items")
      .select("*")
      .order("shop_id", { ascending: true })
      .order("name", { ascending: true });
    if (error) throw error;
    return res.json({ success: true, rates: data || [] });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

app.post("/api/admin/business/rates", requireAdmin, async (req, res) => {
  try {
    const shop_id = String(req.body?.shop_id || "").trim();
    const name = String(req.body?.name || "").trim().slice(0, 160);
    const unit = String(req.body?.unit || "").trim().slice(0, 40);
    const price = Number(req.body?.price);
    if (!shop_id || !name || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({ success: false, message: "दुकान, सामान और सही अलग बिज़नेस रेट भरें।" });
    }
    const { data, error } = await supabase
      .from("rationsetu_business_rate_items")
      .insert({ shop_id, name, unit, price, is_active: true })
      .select()
      .single();
    if (error) throw error;
    return res.status(201).json({ success: true, rate: data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

app.post("/api/admin/business/entries", requireAdmin, async (req, res) => {
  try {
    const shop_id = String(req.body?.shop_id || "").trim();
    const entry_type = String(req.body?.entry_type || "").trim();
    const gross_amount = Number(req.body?.gross_amount);
    const entry_date = req.body?.entry_date || new Date().toISOString();
    const note = String(req.body?.note || "").trim().slice(0, 1000);
    if (!shop_id || !["shop_sale", "delivery"].includes(entry_type) ||
        !Number.isFinite(gross_amount) || gross_amount <= 0) {
      return res.status(400).json({ success: false, message: "दुकान, हिसाब का प्रकार और सही राशि भरें।" });
    }

    const isDelivery = entry_type === "delivery";
    const shopkeeper_amount = isDelivery ? 0 : Number((gross_amount * 0.97).toFixed(2));
    const platform_amount = isDelivery ? 0 : Number((gross_amount - shopkeeper_amount).toFixed(2));
    const delivery_person_amount = isDelivery ? Number((gross_amount * 0.90).toFixed(2)) : 0;
    const delivery_platform_amount = isDelivery ? Number((gross_amount - delivery_person_amount).toFixed(2)) : 0;

    const { data, error } = await supabase
      .from("rationsetu_business_entries")
      .insert({
        shop_id, entry_type, gross_amount, entry_date, note,
        shopkeeper_amount, platform_amount,
        delivery_person_amount, delivery_platform_amount
      })
      .select()
      .single();
    if (error) throw error;
    return res.status(201).json({ success: true, entry: data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

app.patch("/api/admin/business/shops/:id", requireAdmin, async(req,res)=>{
  try{
    const updates={};
    if(req.body?.name!==undefined){updates.name=String(req.body.name||"").trim().slice(0,120);if(!updates.name)return res.status(400).json({success:false,message:"दुकान का नाम जरूरी है।"});}
    if(req.body?.address!==undefined)updates.address=String(req.body.address||"").trim().slice(0,300);
    if(req.body?.is_active!==undefined){if(typeof req.body.is_active!=="boolean")return res.status(400).json({success:false,message:"is_active must be true or false"});updates.is_active=req.body.is_active;}
    if(!Object.keys(updates).length)return res.status(400).json({success:false,message:"कोई बदलाव नहीं दिया गया।"});
    updates.updated_at=new Date().toISOString();
    const {data,error}=await supabase.from("rationsetu_business_shops").update(updates).eq("id",req.params.id).select().single();
    if(error)throw error;return res.json({success:true,shop:data});
  }catch(error){return res.status(500).json({success:false,message:error.message});}
});

// ================= START SERVER =================

app.listen(PORT, "0.0.0.0", () => {
  console.log(`RationSetu server running on port ${PORT}`);
});   

