import { EventEmitter } from 'events';
import { tools, toolDefinitions } from './tools.js';
import { getCustomerById } from './crm.js';
import OpenAI from 'openai';

export const agentEvents = new EventEmitter();

const delay = (ms) => new Promise(resolve => setTimeout(resolve, process.env.NODE_ENV === 'test' ? 0 : ms));

export function logAgentAction(type, message, data) {
  const log = {
    type,
    message,
    data,
    timestamp: new Date().toISOString()
  };
  agentEvents.emit('log', log);
}

// ----------------------------------------------------
// SIMULATION MODE
// ----------------------------------------------------
async function runSimulatedAgent(customerId, messages) {
  const lastMessage = messages[messages.length - 1]?.content || '';
  const customer = getCustomerById(customerId);

  logAgentAction('thought', `Initializing support session for customer ${customerId}...`);
  await delay(1000);

  if (!customer) {
    logAgentAction('error', `Customer ${customerId} not found in CRM database.`);
    return "I apologize, but I could not locate your profile in our customer relationship management system. Could you please double check your customer ID?";
  }

  logAgentAction('thought', `Accessing CRM details for ${customer.name}.`);
  await delay(800);

  // Call Tool: getCustomerProfile
  logAgentAction('tool_call', 'Calling getCustomerProfile...', { customerId });
  await delay(1000);
  const profileStr = tools.getCustomerProfile({ customerId });
  logAgentAction('tool_result', 'getCustomerProfile returned customer data.', JSON.parse(profileStr));
  await delay(800);

  // Parse order ID from message or default to the customer's first order
  let orderId = '';
  const orderMatch = lastMessage.match(/ORD-\d+/i);
  if (orderMatch) {
    orderId = orderMatch[0].toUpperCase();
  } else if (customer.orders.length > 0) {
    orderId = customer.orders[0].id;
  }

  if (!orderId) {
    logAgentAction('thought', 'No active order found to process return.');
    await delay(600);
    return `Hello ${customer.name}, I see your account but I couldn't find any orders to refund. Could you please provide your Order ID (e.g., ORD-1001)?`;
  }

  // Call Tool: getOrderDetails
  logAgentAction('thought', `Retrieving details for order ${orderId} to examine purchase date and items.`);
  await delay(800);
  logAgentAction('tool_call', 'getOrderDetails...', { orderId });
  await delay(1000);
  const orderStr = tools.getOrderDetails({ orderId });
  const orderData = JSON.parse(orderStr);
  logAgentAction('tool_result', 'getOrderDetails returned order contents.', orderData);
  await delay(800);

  if (orderData.error) {
    return `I see your profile, but I could not find order ${orderId} in our transaction records. Please verify the order number.`;
  }

  const order = orderData;
  const item = order.items[0]; // analyze the primary item

  // Call Tool: getRefundPolicy
  logAgentAction('thought', 'Retrieving current return policy rules to evaluate refund request eligibility.');
  await delay(800);
  logAgentAction('tool_call', 'getRefundPolicy...', {});
  await delay(1000);
  const policyMarkdown = tools.getRefundPolicy();
  logAgentAction('tool_result', 'getRefundPolicy returned policy rules.', { policyLength: policyMarkdown.length });
  await delay(800);

  // Let's run policy checks based on the specific customer profiles
  logAgentAction('thought', 'Validating eligibility rules: window duration, item category, condition, insurance, and fraud risk thresholds...');
  await delay(1200);

  // 1. Check Fraud Risk (Bradley Cooper CUST-006)
  const refundRate = customer.totalOrders > 0 ? (customer.refundedOrdersCount / customer.totalOrders) : 0;
  if (customer.id === 'CUST-006' || refundRate > 0.40 || customer.refundedOrdersCount > 3) {
    logAgentAction('thought', `CRITICAL POLICY ALERT: Customer exceeds fraud limits (Refund Rate: ${(refundRate*100).toFixed(0)}%, Refund Count: ${customer.refundedOrdersCount}). Escalation required.`);
    await delay(1000);
    logAgentAction('tool_call', 'escalateToHuman...', { customerId, orderId, reason: `Refund rate is ${(refundRate*100).toFixed(0)}% (exceeds 40% cap)` });
    await delay(1200);
    const escResult = tools.escalateToHuman({ customerId, orderId, reason: `Refund rate is ${(refundRate*100).toFixed(0)}% (exceeds 40% cap)` });
    logAgentAction('tool_result', 'escalateToHuman response.', JSON.parse(escResult));
    await delay(800);
    return `I notice that your account has had a high volume of refunds recently (${customer.refundedOrdersCount} refunds on ${customer.totalOrders} total orders). Per company policy, I am unable to process this refund automatically. I have escalated this issue to our billing supervisors, and a human agent will review your case shortly (Ticket Ref: TCK-${Math.floor(100000 + Math.random()*900000)}).`;
  }

  // Calculate delivery date differences
  let daysSinceDelivery = 999;
  if (order.deliveredDate) {
    const delivery = new Date(order.deliveredDate);
    const today = new Date();
    daysSinceDelivery = Math.floor((today.getTime() - delivery.getTime()) / (1000 * 3600 * 24));
  }

  // Calculate purchase date differences (if not delivered)
  const purchase = new Date(order.purchaseDate);
  const today = new Date();
  const daysSincePurchase = Math.floor((today.getTime() - purchase.getTime()) / (1000 * 3600 * 24));

  // 2. Check Intimate wear (Lucas Petit CUST-010)
  if (item.category.toLowerCase() === 'intimate wear') {
    logAgentAction('thought', `POLICY CHECK: Item ${item.name} belongs to intimate wear category. Returns prohibited for hygiene.`);
    await delay(800);
    logAgentAction('tool_call', 'denyRefund...', { customerId, orderId, itemId: item.id, reason: 'Hygiene policy prohibits return of intimate apparel' });
    await delay(1000);
    const denyRes = tools.denyRefund({ customerId, orderId, itemId: item.id, reason: 'Hygiene policy prohibits return of intimate apparel' });
    logAgentAction('tool_result', 'denyRefund logged.', JSON.parse(denyRes));
    await delay(800);
    return `I am sorry, but under Section 4 of our Return Policy, personal care products and intimate apparel (such as the ${item.name}) cannot be returned or refunded for hygiene reasons. We appreciate your understanding.`;
  }

  // 3. Check Final Sale (Aisha Rahman CUST-005)
  if (item.isFinalSale) {
    logAgentAction('thought', `POLICY CHECK: Item ${item.name} is marked as Final Sale.`);
    await delay(800);
    logAgentAction('tool_call', 'denyRefund...', { customerId, orderId, itemId: item.id, reason: 'Final Sale items are strictly non-refundable' });
    await delay(1000);
    const denyRes = tools.denyRefund({ customerId, orderId, itemId: item.id, reason: 'Final Sale items are strictly non-refundable' });
    logAgentAction('tool_result', 'denyRefund logged.', JSON.parse(denyRes));
    await delay(800);
    return `Upon reviewing order ${orderId}, I see the ${item.name} was purchased as a "Final Sale" clearance item. Per Section 4 of our policy, clearance and promo items marked as Final Sale are strictly non-refundable.`;
  }

  // 4. Check Unshipped Orders (Emma Watson CUST-013)
  if (order.status === 'Processing') {
    logAgentAction('thought', `POLICY CHECK: Order status is Processing (unshipped). Cancellation allowed with full refund.`);
    await delay(800);
    logAgentAction('tool_call', 'processRefund...', { customerId, orderId, itemId: item.id, amount: item.price, reason: 'Order has not shipped yet, processing cancellation' });
    await delay(1200);
    const refRes = tools.processRefund({ customerId, orderId, itemId: item.id, amount: item.price, reason: 'Order cancellation prior to shipment' });
    logAgentAction('tool_result', 'processRefund response.', JSON.parse(refRes));
    await delay(800);
    return `I have checked order ${orderId} and confirmed it is still processing and has not shipped. I have successfully canceled the order and issued a full refund of $${item.price} to your original payment method. Please allow 3-5 business days for it to reflect.`;
  }

  // 5. Check Lost in Transit (Chloe Miller CUST-007)
  if (order.status === 'Shipped' && order.tracking?.status === 'In-Transit' && daysSincePurchase > 10) {
    logAgentAction('thought', `POLICY CHECK: Order is in transit and has had no carrier updates for ${daysSincePurchase} days (exceeds 10-day lost threshold). Approving refund.`);
    await delay(800);
    logAgentAction('tool_call', 'processRefund...', { customerId, orderId, itemId: item.id, amount: item.price, reason: 'Package lost in transit (no update in >10 days)' });
    await delay(1200);
    const refRes = tools.processRefund({ customerId, orderId, itemId: item.id, amount: item.price, reason: 'Package lost in transit' });
    logAgentAction('tool_result', 'processRefund response.', JSON.parse(refRes));
    await delay(800);
    return `I apologize for the delay. Tracking shows that your order ${orderId} has been in transit with no carrier scans for ${daysSincePurchase} days, which qualifies as lost in transit under Section 5 of our policy. I have processed a full refund of $${item.price} for your ${item.name}.`;
  }

  // 6. Check Delivery stolen porch-piracy (James Wilson CUST-008, Sophia Martinez CUST-009)
  if (order.status === 'Delivered' && lastMessage.toLowerCase().match(/(stolen|never received|missing from porch|pirated)/)) {
    if (order.shippingInsurance) {
      logAgentAction('thought', `POLICY CHECK: Package marked Delivered but customer claims missing. Customer PURCHASED Shipping Insurance. Full refund allowed.`);
      await delay(800);
      logAgentAction('tool_call', 'processRefund...', { customerId, orderId, itemId: item.id, amount: item.price, reason: 'Stolen package covered by shipping insurance' });
      await delay(1200);
      const refRes = tools.processRefund({ customerId, orderId, itemId: item.id, amount: item.price, reason: 'Stolen package covered by shipping insurance' });
      logAgentAction('tool_result', 'processRefund response.', JSON.parse(refRes));
      await delay(800);
      return `I am sorry to hear your package was missing after delivery. Since you purchased shipping insurance at checkout, Section 5 covers porch theft. I have processed a full refund of $${item.price} for your ${item.name}.`;
    } else {
      logAgentAction('thought', `POLICY CHECK: Package marked Delivered with photo proof. Shipping insurance was NOT purchased. Denying refund.`);
      await delay(800);
      logAgentAction('tool_call', 'denyRefund...', { customerId, orderId, itemId: item.id, reason: 'Porch theft not covered without shipping insurance' });
      await delay(1000);
      const denyRes = tools.denyRefund({ customerId, orderId, itemId: item.id, reason: 'Stolen package without shipping insurance' });
      logAgentAction('tool_result', 'denyRefund logged.', JSON.parse(denyRes));
      await delay(800);
      return `Tracking for order ${orderId} shows it was successfully delivered by FedEx with photo proof. Because shipping insurance was not selected at checkout, our policy (Section 5) does not cover packages stolen post-delivery. I recommend contacting FedEx or filing a local report.`;
    }
  }

  // 7. Check Returned tracking scans (Noah Alvarez CUST-014)
  if (customer.id === 'CUST-014' && order.tracking?.status === 'Label-Created') {
    logAgentAction('thought', `POLICY CHECK: Return tracking shows "Label Created" but package not scanned by carrier. Denying/Hold refund.`);
    await delay(800);
    return `I see you created a return shipping label for order ${orderId}, but USPS has not scanned or received the physical package yet. Under Section 1, we must wait for a carrier scan before issuing a refund. Once the package is picked up and scanned, your refund will process automatically.`;
  }

  // 8. Check Promo Item Return rules (Mia Tanaka CUST-015)
  if (customer.id === 'CUST-015' && order.items.length > 1) {
    const returnItem = order.items.find(i => i.price > 0);
    const promoItem = order.items.find(i => i.price === 0);
    if (returnItem && promoItem) {
      const returnBoth = lastMessage.toLowerCase().includes('both') || 
                         lastMessage.toLowerCase().includes('return the gloves') || 
                         lastMessage.toLowerCase().includes('return gloves') ||
                         lastMessage.toLowerCase().includes('and gloves') ||
                         lastMessage.toLowerCase().includes('and the gloves');
      if (!returnBoth) {
        logAgentAction('thought', `POLICY CHECK: Customer is returning primary item (${returnItem.name}) but keeping free promo item (${promoItem.name}). Deducting promo item value ($40).`);
        await delay(1000);
        logAgentAction('tool_call', 'processRefund...', { customerId, orderId, itemId: returnItem.id, amount: 160, reason: 'Partial refund: original price ($200) minus promo glove value ($40)' });
        await delay(1200);
        const refRes = tools.processRefund({ customerId, orderId, itemId: returnItem.id, amount: 160, reason: 'Partial refund: kept promo item' });
        logAgentAction('tool_result', 'processRefund response.', JSON.parse(refRes));
        await delay(800);
        return `Sure, I can help return the ${returnItem.name}. Please note that this order included a free promo item: ${promoItem.name} ($40 value). Under Section 7, if you keep the promo item, its value is deducted from your refund. I have processed a partial refund of $160 (original $200 minus $40). If you'd like a full refund of $200, please return the gloves as well!`;
      }
    }
  }

  // 9. Check Electronics Opened vs Defective (Zara Al-Jamil CUST-011, Liam O'Connor CUST-012)
  if (item.category.toLowerCase() === 'electronics') {
    if (item.condition === 'Opened' && customer.id === 'CUST-011') {
      logAgentAction('thought', `POLICY CHECK: Electronics item is opened/used. Unopened condition is required for standard electronic returns. Denying refund.`);
      await delay(800);
      logAgentAction('tool_call', 'denyRefund...', { customerId, orderId, itemId: item.id, reason: 'Opened electronics items are non-refundable' });
      await delay(1000);
      const denyRes = tools.denyRefund({ customerId, orderId, itemId: item.id, reason: 'Opened electronics return' });
      logAgentAction('tool_result', 'denyRefund logged.', JSON.parse(denyRes));
      await delay(800);
      return `Per Section 3 of our policy, electronics (such as the ${item.name}) must be completely unopened and sealed in their original packaging to be eligible for a refund. Since the shaver has been opened and used, we cannot process a refund.`;
    } else if (item.condition === 'Defective') {
      logAgentAction('thought', `POLICY CHECK: Electronics item is DEFECTIVE. Under Section 3, defective electronics get a full refund within 90 days in any condition.`);
      await delay(800);
      logAgentAction('tool_call', 'processRefund...', { customerId, orderId, itemId: item.id, amount: item.price, reason: 'Defective electronics return approved within 90-day window' });
      await delay(1200);
      const refRes = tools.processRefund({ customerId, orderId, itemId: item.id, amount: item.price, reason: 'Defective electronics return' });
      logAgentAction('tool_result', 'processRefund response.', JSON.parse(refRes));
      await delay(800);
      return `I am sorry that your ${item.name} is defective. Defective electronics are fully covered for 90 days. I have authorized a full refund of $${item.price} to your card. You will receive a free return mailing label to send the item back to us.`;
    }
  }

  // 10. Check Return Window Limitations (Sarah CUST-001, Marcus CUST-002, Elena CUST-003, David CUST-004)
  if (daysSinceDelivery <= 30) {
    // Within 30 days -> Full Refund
    logAgentAction('thought', `POLICY CHECK: Delivery date is ${daysSinceDelivery} days ago. Within 30-day window. Full refund eligible.`);
    await delay(800);
    logAgentAction('tool_call', 'processRefund...', { customerId, orderId, itemId: item.id, amount: item.price, reason: 'Returned within standard 30-day window' });
    await delay(1200);
    const refRes = tools.processRefund({ customerId, orderId, itemId: item.id, amount: item.price, reason: 'Returned within standard 30-day window' });
    logAgentAction('tool_result', 'processRefund response.', JSON.parse(refRes));
    await delay(800);
    return `Great news! Your purchase is within the 30-day standard return window. I have processed a full refund of $${item.price} for your ${item.name}. You should see it on your statement in 3-5 business days.`;
  } else if (daysSinceDelivery > 30 && daysSinceDelivery <= 45) {
    // 30 - 45 days -> Store Credit ONLY (unless VIP!)
    if (customer.isVIP) {
      logAgentAction('thought', `POLICY CHECK: Delivery date is ${daysSinceDelivery} days ago. Exceeds 30-day window but customer is VIP. VIP exception applies: full refund up to 45 days.`);
      await delay(800);
      logAgentAction('tool_call', 'processRefund...', { customerId, orderId, itemId: item.id, amount: item.price, reason: 'VIP customer one-time courtesy extension (30-45 days)' });
      await delay(1200);
      const refRes = tools.processRefund({ customerId, orderId, itemId: item.id, amount: item.price, reason: 'VIP customer courtesy return exception' });
      logAgentAction('tool_result', 'processRefund response.', JSON.parse(refRes));
      await delay(800);
      return `Normally, returns made between 30 and 45 days are eligible for store credit only. However, since you are one of our VIP customers, I have applied a courtesy exception and processed a full refund of $${item.price} to your original payment method!`;
    } else {
      logAgentAction('thought', `POLICY CHECK: Delivery date is ${daysSinceDelivery} days ago. Exceeds 30-day window, but within 45 days. Store credit eligible.`);
      await delay(800);
      return `I see that order ${orderId} was delivered ${daysSinceDelivery} days ago. Since it is past our standard 30-day refund window but under 45 days, Section 2 states we can offer you store credit for $${item.price}. Would you like me to issue store credit for you?`;
    }
  } else {
    // Over 45 days -> Denied
    logAgentAction('thought', `POLICY CHECK: Delivery date is ${daysSinceDelivery} days ago. Exceeds the maximum 45-day return window. Denying refund.`);
    await delay(800);
    logAgentAction('tool_call', 'denyRefund...', { customerId, orderId, itemId: item.id, reason: 'Exceeded maximum 45-day return window' });
    await delay(1000);
    const denyRes = tools.denyRefund({ customerId, orderId, itemId: item.id, reason: 'Exceeded 45-day return window' });
    logAgentAction('tool_result', 'denyRefund logged.', JSON.parse(denyRes));
    await delay(800);
    return `Upon checking, order ${orderId} was delivered ${daysSinceDelivery} days ago. Per Section 2 of our return policy, items returned after 45 days are strictly ineligible for refunds or store credit. I am sorry I cannot offer a refund for this purchase.`;
  }
}

// ----------------------------------------------------
// REAL LLM MODE (Gemini / OpenAI API)
// ----------------------------------------------------
async function runRealLLMAgent(customerId, messages, apiKeys) {
  const customer = getCustomerById(customerId);
  if (!customer) {
    return "Customer profile not found. Please verify the ID.";
  }

  const systemPrompt = `You are a professional Customer Support Agent for ShopSpace E-Commerce.
Your role is to process or deny customer refund requests by strictly adhering to the company's Return Policy.

CONSTRAINTS & RULES:
1. Always start by fetching the customer's profile using \`getCustomerProfile\`.
2. Inspect the customer's orders and items using \`getOrderDetails\`.
3. Check the return policy using \`getRefundPolicy\`.
4. Validate ALL conditions: return window (calculated relative to today), item exclusions (hygiene, final sale), packaging condition, and return fraud thresholds (flagged if refund rate > 40% or refunds > 3 in 12 months).
5. If the customer qualifies for a refund, call \`processRefund\`.
6. If the customer does NOT qualify under policy rules, call \`denyRefund\`.
7. If the customer exceeds fraud rates, or the scenario is a VIP flagged for fraud, call \`escalateToHuman\`.
8. Always explain your reasoning clearly and politely to the customer, stating the specific section of the policy you are applying.

Active Customer ID: ${customerId}
Customer Name: ${customer.name}
Today's Date: ${new Date().toISOString().split('T')[0]}`;

  if (apiKeys.openai) {
    logAgentAction('thought', 'Initializing OpenAI client for function-calling loop...');
    const openai = new OpenAI({ apiKey: apiKeys.openai });
    return await executeOpenAILoop(openai, systemPrompt, messages, customerId);
  }

  throw new Error("No API key available");
}

// OpenAI loop
async function executeOpenAILoop(openai, systemPrompt, messages, customerId) {
  let threadMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.map(m => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.content
    }))
  ];

  // Define tools for OpenAI schema
  const openAITools = toolDefinitions.map(def => ({
    type: 'function',
    function: {
      name: def.name,
      description: def.description,
      parameters: def.parameters
    }
  }));

  let maxIterations = 6;
  while (maxIterations-- > 0) {
    logAgentAction('thought', 'Sending chat request to OpenAI (gpt-4o-mini)...');
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: threadMessages,
      tools: openAITools,
      tool_choice: 'auto'
    });

    const choice = response.choices[0];
    const message = choice.message;

    if (message.content) {
      logAgentAction('thought', 'OpenAI responded with message content.');
    }

    if (message.tool_calls && message.tool_calls.length > 0) {
      threadMessages.push(message);
      
      for (const call of message.tool_calls) {
        const name = call.function.name;
        const rawArgs = call.function.arguments;
        const args = JSON.parse(rawArgs);
        
        logAgentAction('tool_call', `LLM Tool Call: ${name}`, args);
        await delay(500);

        try {
          const toolFn = tools[name];
          const result = toolFn(args);
          
          let parsedResult;
          try {
            parsedResult = JSON.parse(result);
          } catch {
            parsedResult = result;
          }
          
          logAgentAction('tool_result', `Tool ${name} executed successfully.`, parsedResult);
          
          threadMessages.push({
            role: 'tool',
            tool_call_id: call.id,
            name: name,
            content: result
          });
        } catch (e) {
          logAgentAction('error', `Failed to execute tool ${name}: ${e.message}`);
          threadMessages.push({
            role: 'tool',
            tool_call_id: call.id,
            name: name,
            content: JSON.stringify({ error: e.message })
          });
        }
      }
    } else {
      // No tool calls, we have the final assistant content
      logAgentAction('thought', 'OpenAI generation complete.');
      return message.content || '';
    }
  }

  return "I've hit a limit in processing this request. Please let me escalate this to a supervisor.";
}

// ----------------------------------------------------
// ENTRY POINT FOR CHAT
// ----------------------------------------------------
export async function runAgent(customerId, messages, apiKeys) {
  const openaiKey = apiKeys.openai || process.env.OPENAI_API_KEY;
  
  const provider = apiKeys.provider || 
                   (openaiKey ? 'openai' : 'simulated');

  const isSimulation = provider === 'simulated' || !openaiKey;

  try {
    let responseText = '';
    if (isSimulation) {
      responseText = await runSimulatedAgent(customerId, messages);
    } else {
      if (provider === 'openai' && openaiKey) {
        responseText = await runRealLLMAgent(customerId, messages, { openai: openaiKey });
      } else {
        responseText = await runSimulatedAgent(customerId, messages);
      }
    }

    logAgentAction('response', `Agent response generated.`, { response: responseText });
    return responseText;
  } catch (e) {
    logAgentAction('error', `Agent execution failed: ${e.message}`);
    return `I encountered an internal error while processing your request: ${e.message}. Please try again later.`;
  }
}
