import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { getCustomerById, getCustomers, updateOrder, updateCustomerRefundCount } from './crm.js';

// Helper to get absolute path to policy file in ES module scope
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const POLICY_PATH = path.join(__dirname, 'policy.md');

export const toolDefinitions = [
  {
    name: 'getCustomerProfile',
    description: 'Retrieves a customer profile including contact info, lifetime value, return rate statistics, and list of orders.',
    parameters: {
      type: 'object',
      properties: {
        customerId: {
          type: 'string',
          description: 'The unique ID of the customer (e.g., CUST-001).'
        }
      },
      required: ['customerId']
    }
  },
  {
    name: 'getOrderDetails',
    description: 'Retrieves complete details of a specific order including purchase date, tracking status, shipping insurance selection, and items.',
    parameters: {
      type: 'object',
      properties: {
        orderId: {
          type: 'string',
          description: 'The unique ID of the order (e.g., ORD-1001).'
        }
      },
      required: ['orderId']
    }
  },
  {
    name: 'getRefundPolicy',
    description: 'Retrieves the complete, strict refund and return policy document for ShopSpace.',
    parameters: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'processRefund',
    description: 'Processes a refund for a specific item in an order. Use only if all return policy rules are met.',
    parameters: {
      type: 'object',
      properties: {
        customerId: {
          type: 'string',
          description: 'The ID of the customer.'
        },
        orderId: {
          type: 'string',
          description: 'The ID of the order.'
        },
        itemId: {
          type: 'string',
          description: 'The ID of the item being refunded.'
        },
        amount: {
          type: 'number',
          description: 'The amount to be refunded.'
        },
        reason: {
          type: 'string',
          description: 'The validated reason for approval (e.g., "Returned within 30-day window", "VIP courtesy refund").'
        }
      },
      required: ['customerId', 'orderId', 'itemId', 'amount', 'reason']
    }
  },
  {
    name: 'denyRefund',
    description: 'Officially denies a refund request and notifies the customer of the specific policy violation rule.',
    parameters: {
      type: 'object',
      properties: {
        customerId: {
          type: 'string',
          description: 'The ID of the customer.'
        },
        orderId: {
          type: 'string',
          description: 'The ID of the order.'
        },
        itemId: {
          type: 'string',
          description: 'The ID of the item.'
        },
        reason: {
          type: 'string',
          description: 'The detailed reason for denial based on the refund policy (e.g., "Exceeded 45-day return window", "Item is final sale").'
        }
      },
      required: ['customerId', 'orderId', 'itemId', 'reason']
    }
  },
  {
    name: 'escalateToHuman',
    description: 'Escalates a complex case, potential fraud case, or severe customer disagreement to a human support supervisor.',
    parameters: {
      type: 'object',
      properties: {
        customerId: {
          type: 'string',
          description: 'The ID of the customer.'
        },
        orderId: {
          type: 'string',
          description: 'The ID of the order.'
        },
        reason: {
          type: 'string',
          description: 'The reason for escalation (e.g., "Customer return rate exceeds 40% threshold", "VIP flagged for fraud review").'
        }
      },
      required: ['customerId', 'orderId', 'reason']
    }
  }
];

export const tools = {
  getCustomerProfile: (args) => {
    const customer = getCustomerById(args.customerId);
    if (!customer) {
      return JSON.stringify({ error: `Customer with ID ${args.customerId} not found.` });
    }
    
    // Calculate refund rate
    const refundRate = customer.totalOrders > 0 
      ? ((customer.refundedOrdersCount / customer.totalOrders) * 100).toFixed(1) + '%' 
      : '0%';

    return JSON.stringify({
      id: customer.id,
      name: customer.name,
      email: customer.email,
      lifetimeValue: customer.lifetimeValue,
      totalOrders: customer.totalOrders,
      refundedOrdersCount: customer.refundedOrdersCount,
      refundRate: refundRate,
      isVIP: customer.isVIP,
      ordersSummary: customer.orders.map(o => ({
        id: o.id,
        purchaseDate: o.purchaseDate,
        status: o.status,
        itemsCount: o.items.length,
        totalAmount: o.items.reduce((sum, item) => sum + item.price, 0)
      }))
    }, null, 2);
  },

  getOrderDetails: (args) => {
    const allCustomers = getCustomers();
    let orderMatch = null;
    let customerMatchId = '';

    for (const c of allCustomers) {
      const o = c.orders.find(ord => ord.id === args.orderId);
      if (o) {
        orderMatch = o;
        customerMatchId = c.id;
        break;
      }
    }

    if (!orderMatch) {
      return JSON.stringify({ error: `Order with ID ${args.orderId} not found.` });
    }

    return JSON.stringify({
      orderId: orderMatch.id,
      customerId: customerMatchId,
      purchaseDate: orderMatch.purchaseDate,
      deliveredDate: orderMatch.deliveredDate,
      status: orderMatch.status,
      shippingInsurance: orderMatch.shippingInsurance,
      items: orderMatch.items,
      tracking: orderMatch.tracking
    }, null, 2);
  },

  getRefundPolicy: () => {
    try {
      if (fs.existsSync(POLICY_PATH)) {
        return fs.readFileSync(POLICY_PATH, 'utf-8');
      }
      return "Refund policy file not found. Default policy is 30 days standard return, no final sale.";
    } catch (e) {
      return `Error reading policy: ${e.message}`;
    }
  },

  processRefund: (args) => {
    const success = updateOrder(args.customerId, args.orderId, { status: 'Refunded' });
    if (!success) {
      return JSON.stringify({ error: `Failed to process refund. Order ${args.orderId} or Customer ${args.customerId} not found.` });
    }
    updateCustomerRefundCount(args.customerId);
    return JSON.stringify({
      status: "SUCCESS",
      message: `Refund of $${args.amount} for item ${args.itemId} in order ${args.orderId} has been successfully processed.`,
      transactionId: `REF-${Math.floor(100000 + Math.random() * 900000)}`,
      reason: args.reason
    }, null, 2);
  },

  denyRefund: (args) => {
    updateOrder(args.customerId, args.orderId, { status: 'Delivered' }); // remains delivered but request rejected
    return JSON.stringify({
      status: "REFUND_DENIED",
      message: `Refund request for item ${args.itemId} in order ${args.orderId} has been denied.`,
      reason: args.reason
    }, null, 2);
  },

  escalateToHuman: (args) => {
    return JSON.stringify({
      status: "ESCALATED",
      message: `Case regarding order ${args.orderId} has been escalated to a customer support supervisor.`,
      ticketId: `TCK-${Math.floor(100000 + Math.random() * 900000)}`,
      reason: args.reason
    }, null, 2);
  }
};
