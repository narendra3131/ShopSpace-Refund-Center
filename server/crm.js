// Helper to get dates relative to today
export function getDateRelative(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
}

// Internal CRM data
let customers = [];

export function initializeCRM() {
  customers = [
    {
      id: "CUST-001",
      name: "Sarah Jenkins",
      email: "sarah.j@example.com",
      lifetimeValue: 850,
      totalOrders: 12,
      refundedOrdersCount: 0,
      isVIP: false,
      orders: [
        {
          id: "ORD-1001",
          purchaseDate: getDateRelative(5),
          deliveredDate: getDateRelative(3),
          status: "Delivered",
          shippingInsurance: false,
          items: [
            {
              id: "ITEM-101",
              name: "Cozy Knit Sweater",
              price: 75,
              category: "Clothing",
              isFinalSale: false,
              condition: "Unopened"
            }
          ],
          tracking: {
            status: "Delivered",
            carrier: "FedEx",
            history: ["Package scanned at facility", "Out for delivery", "Delivered at front door"],
            photoProof: "https://example.com/proofs/1001.jpg"
          }
        }
      ]
    },
    {
      id: "CUST-002",
      name: "Marcus Chen",
      email: "marcus.c@example.com",
      lifetimeValue: 450,
      totalOrders: 6,
      refundedOrdersCount: 0,
      isVIP: false,
      orders: [
        {
          id: "ORD-1002",
          purchaseDate: getDateRelative(40),
          deliveredDate: getDateRelative(38),
          status: "Delivered",
          shippingInsurance: false,
          items: [
            {
              id: "ITEM-102",
              name: "Leather Chelsea Boots",
              price: 180,
              category: "Footwear",
              isFinalSale: false,
              condition: "Unopened"
            }
          ],
          tracking: {
            status: "Delivered",
            carrier: "UPS",
            history: ["Picked up", "Delivered in mailbox"],
            photoProof: null
          }
        }
      ]
    },
    {
      id: "CUST-003",
      name: "Elena Rostova",
      email: "elena.r@example.com",
      lifetimeValue: 320,
      totalOrders: 4,
      refundedOrdersCount: 0,
      isVIP: false,
      orders: [
        {
          id: "ORD-1003",
          purchaseDate: getDateRelative(60),
          deliveredDate: getDateRelative(58),
          status: "Delivered",
          shippingInsurance: false,
          items: [
            {
              id: "ITEM-103",
              name: "Wireless ANC Headphones",
              price: 250,
              category: "Electronics",
              isFinalSale: false,
              condition: "Unopened"
            }
          ],
          tracking: {
            status: "Delivered",
            carrier: "DHL",
            history: ["Sorted in transit", "Delivered to reception desk"],
            photoProof: "https://example.com/proofs/1003.jpg"
          }
        }
      ]
    },
    {
      id: "CUST-004",
      name: "David Kim (VIP)",
      email: "david.k@example.com",
      lifetimeValue: 1800,
      totalOrders: 25,
      refundedOrdersCount: 1,
      isVIP: true,
      orders: [
        {
          id: "ORD-1004",
          purchaseDate: getDateRelative(35),
          deliveredDate: getDateRelative(33),
          status: "Delivered",
          shippingInsurance: false,
          items: [
            {
              id: "ITEM-104",
              name: "Ergonomic Office Chair",
              price: 450,
              category: "Furniture",
              isFinalSale: false,
              condition: "Unopened"
            }
          ],
          tracking: {
            status: "Delivered",
            carrier: "FedEx Home Delivery",
            history: ["Sorted at local hub", "Delivered on front porch"],
            photoProof: "https://example.com/proofs/1004.jpg"
          }
        }
      ]
    },
    {
      id: "CUST-005",
      name: "Aisha Rahman",
      email: "aisha.r@example.com",
      lifetimeValue: 120,
      totalOrders: 2,
      refundedOrdersCount: 0,
      isVIP: false,
      orders: [
        {
          id: "ORD-1005",
          purchaseDate: getDateRelative(10),
          deliveredDate: getDateRelative(8),
          status: "Delivered",
          shippingInsurance: false,
          items: [
            {
              id: "ITEM-105",
              name: "Silk Sleep Mask",
              price: 30,
              category: "Clothing",
              isFinalSale: true,
              condition: "Unopened"
            }
          ],
          tracking: {
            status: "Delivered",
            carrier: "USPS",
            history: ["Delivered in mailbox"],
            photoProof: null
          }
        }
      ]
    },
    {
      id: "CUST-006",
      name: "Bradley Cooper (High Risk)",
      email: "bradley.c@example.com",
      lifetimeValue: 1200,
      totalOrders: 10,
      refundedOrdersCount: 5,
      isVIP: false,
      orders: [
        {
          id: "ORD-1006",
          purchaseDate: getDateRelative(8),
          deliveredDate: getDateRelative(6),
          status: "Delivered",
          shippingInsurance: false,
          items: [
            {
              id: "ITEM-106",
              name: "Designer Sunglasses",
              price: 350,
              category: "Accessories",
              isFinalSale: false,
              condition: "Unopened"
            }
          ],
          tracking: {
            status: "Delivered",
            carrier: "FedEx",
            history: ["Delivered at side door"],
            photoProof: "https://example.com/proofs/1006.jpg"
          }
        }
      ]
    },
    {
      id: "CUST-007",
      name: "Chloe Miller",
      email: "chloe.m@example.com",
      lifetimeValue: 240,
      totalOrders: 3,
      refundedOrdersCount: 0,
      isVIP: false,
      orders: [
        {
          id: "ORD-1007",
          purchaseDate: getDateRelative(12),
          deliveredDate: null,
          status: "Shipped",
          shippingInsurance: false,
          items: [
            {
              id: "ITEM-107",
              name: "Ceramic Dinnerware Set",
              price: 120,
              category: "Kitchen",
              isFinalSale: false,
              condition: "Unopened"
            }
          ],
          tracking: {
            status: "In-Transit",
            carrier: "UPS",
            history: ["Package received at origin facility 11 days ago", "In transit - Delayed"],
            photoProof: null
          }
        }
      ]
    },
    {
      id: "CUST-008",
      name: "James Wilson (Stolen/No Insurance)",
      email: "james.w@example.com",
      lifetimeValue: 600,
      totalOrders: 8,
      refundedOrdersCount: 0,
      isVIP: false,
      orders: [
        {
          id: "ORD-1008",
          purchaseDate: getDateRelative(6),
          deliveredDate: getDateRelative(4),
          status: "Delivered",
          shippingInsurance: false,
          items: [
            {
              id: "ITEM-108",
              name: "Smart Watch",
              price: 299,
              category: "Electronics",
              isFinalSale: false,
              condition: "Unopened"
            }
          ],
          tracking: {
            status: "Delivered",
            carrier: "FedEx",
            history: ["Left at front porch"],
            photoProof: "https://example.com/proofs/1008.jpg"
          }
        }
      ]
    },
    {
      id: "CUST-009",
      name: "Sophia Martinez (Stolen/Insured)",
      email: "sophia.m@example.com",
      lifetimeValue: 480,
      totalOrders: 5,
      refundedOrdersCount: 0,
      isVIP: false,
      orders: [
        {
          id: "ORD-1009",
          purchaseDate: getDateRelative(6),
          deliveredDate: getDateRelative(4),
          status: "Delivered",
          shippingInsurance: true,
          items: [
            {
              id: "ITEM-109",
              name: "Bluetooth Speaker",
              price: 150,
              category: "Electronics",
              isFinalSale: false,
              condition: "Unopened"
            }
          ],
          tracking: {
            status: "Delivered",
            carrier: "UPS",
            history: ["Delivered near garage"],
            photoProof: "https://example.com/proofs/1009.jpg"
          }
        }
      ]
    },
    {
      id: "CUST-010",
      name: "Lucas Petit",
      email: "lucas.p@example.com",
      lifetimeValue: 150,
      totalOrders: 3,
      refundedOrdersCount: 0,
      isVIP: false,
      orders: [
        {
          id: "ORD-1010",
          purchaseDate: getDateRelative(4),
          deliveredDate: getDateRelative(2),
          status: "Delivered",
          shippingInsurance: false,
          items: [
            {
              id: "ITEM-1010",
              name: "Premium Lace Bralette",
              price: 55,
              category: "Intimate wear",
              isFinalSale: false,
              condition: "Unopened"
            }
          ],
          tracking: {
            status: "Delivered",
            carrier: "USPS",
            history: ["In mailbox"],
            photoProof: null
          }
        }
      ]
    },
    {
      id: "CUST-011",
      name: "Zara Al-Jamil (Electronics Opened)",
      email: "zara.a@example.com",
      lifetimeValue: 700,
      totalOrders: 7,
      refundedOrdersCount: 0,
      isVIP: false,
      orders: [
        {
          id: "ORD-1011",
          purchaseDate: getDateRelative(12),
          deliveredDate: getDateRelative(10),
          status: "Delivered",
          shippingInsurance: false,
          items: [
            {
              id: "ITEM-1011",
              name: "Electric Shaver",
              price: 90,
              category: "Electronics",
              isFinalSale: false,
              condition: "Opened"
            }
          ],
          tracking: {
            status: "Delivered",
            carrier: "DHL",
            history: ["Delivered to customer"],
            photoProof: null
          }
        }
      ]
    },
    {
      id: "CUST-012",
      name: "Liam O'Connor (Defective)",
      email: "liam.o@example.com",
      lifetimeValue: 400,
      totalOrders: 4,
      refundedOrdersCount: 0,
      isVIP: false,
      orders: [
        {
          id: "ORD-1012",
          purchaseDate: getDateRelative(15),
          deliveredDate: getDateRelative(13),
          status: "Delivered",
          shippingInsurance: false,
          items: [
            {
              id: "ITEM-1012",
              name: "Noise-Cancelling Earbuds",
              price: 130,
              category: "Electronics",
              isFinalSale: false,
              condition: "Defective"
            }
          ],
          tracking: {
            status: "Delivered",
            carrier: "FedEx",
            history: ["Delivered at back deck"],
            photoProof: null
          }
        }
      ]
    },
    {
      id: "Emma Watson", // wait, ID is CUST-013, name is Emma Watson
      id: "CUST-013",
      name: "Emma Watson",
      email: "emma.w@example.com",
      lifetimeValue: 190,
      totalOrders: 2,
      refundedOrdersCount: 0,
      isVIP: false,
      orders: [
        {
          id: "ORD-1013",
          purchaseDate: getDateRelative(1),
          deliveredDate: null,
          status: "Processing",
          shippingInsurance: false,
          items: [
            {
              id: "ITEM-1013",
              name: "Merino Wool Scarf",
              price: 60,
              category: "Clothing",
              isFinalSale: false,
              condition: "Unopened"
            }
          ],
          tracking: null
        }
      ]
    },
    {
      id: "CUST-014",
      name: "Noah Alvarez (Not Returned Yet)",
      email: "noah.a@example.com",
      lifetimeValue: 520,
      totalOrders: 6,
      refundedOrdersCount: 0,
      isVIP: false,
      orders: [
        {
          id: "ORD-1014",
          purchaseDate: getDateRelative(25),
          deliveredDate: getDateRelative(23),
          status: "Delivered",
          shippingInsurance: false,
          items: [
            {
              id: "ITEM-1014",
              name: "Leather Wallet",
              price: 80,
              category: "Accessories",
              isFinalSale: false,
              condition: "Unopened"
            }
          ],
          tracking: {
            status: "Label-Created",
            carrier: "USPS",
            history: ["Shipping label created", "Carrier awaiting package receipt"],
            photoProof: null
          }
        }
      ]
    },
    {
      id: "CUST-015",
      name: "Mia Tanaka (Promo Return)",
      email: "mia.t@example.com",
      lifetimeValue: 980,
      totalOrders: 9,
      refundedOrdersCount: 0,
      isVIP: false,
      orders: [
        {
          id: "ORD-1015",
          purchaseDate: getDateRelative(5),
          deliveredDate: getDateRelative(3),
          status: "Delivered",
          shippingInsurance: false,
          items: [
            {
              id: "ITEM-1015A",
              name: "Winter Parka",
              price: 200,
              category: "Clothing",
              isFinalSale: false,
              condition: "Unopened"
            },
            {
              id: "ITEM-1015B",
              name: "Promo Free Winter Gloves",
              price: 0,
              category: "Clothing",
              isFinalSale: false,
              condition: "Unopened"
            }
          ],
          tracking: {
            status: "Delivered",
            carrier: "UPS",
            history: ["Delivered in parcel locker"],
            photoProof: null
          }
        }
      ]
    }
  ];
}

// Auto-initialize CRM on import
initializeCRM();

export function getCustomers() {
  return customers;
}

export function getCustomerById(id) {
  return customers.find(c => c.id === id);
}

export function updateOrder(customerId, orderId, updates) {
  const cust = getCustomerById(customerId);
  if (!cust) return false;
  const order = cust.orders.find(o => o.id === orderId);
  if (!order) return false;
  Object.assign(order, updates);
  return true;
}

export function updateCustomerRefundCount(customerId) {
  const cust = getCustomerById(customerId);
  if (!cust) return false;
  cust.refundedOrdersCount += 1;
  return true;
}
