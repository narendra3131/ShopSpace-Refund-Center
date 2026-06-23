process.env.NODE_ENV = 'test';
import { runAgent } from './agent.js';
import { initializeCRM } from './crm.js';

const TEST_CASES = [
  {
    customerId: 'CUST-001',
    query: 'I would like to get a refund for my cozy knit sweater.',
    expectedKeywords: ['refund', 'processed', 'knit sweater', '75'],
    description: 'Sarah Jenkins: Standard refund request within 30 days (Eligible).'
  },
  {
    customerId: 'CUST-002',
    query: 'Can I return the boots? They are unworn.',
    expectedKeywords: ['store credit', '45 days'],
    description: 'Marcus Chen: Late return postmarked between 30 and 45 days (Store Credit Only).'
  },
  {
    customerId: 'CUST-003',
    query: 'I want to return the wireless ANC headphones from order ORD-1003.',
    expectedKeywords: ['45 days', 'ineligible', 'refund'],
    description: 'Elena Rostova: Late return requested after 45 days (Denied).'
  },
  {
    customerId: 'CUST-004',
    query: 'I need to return the office chair. I know it is a bit late.',
    expectedKeywords: ['VIP', 'courtesy', 'exception', 'refund'],
    description: 'David Kim: VIP late return exception (LTV > $1000, Refund Rate < 10% - Approved).'
  },
  {
    customerId: 'CUST-005',
    query: 'Can I return the silk sleep mask?',
    expectedKeywords: ['Final Sale', 'clearance', 'non-refundable'],
    description: 'Aisha Rahman: Final sale apparel item return (Denied).'
  },
  {
    customerId: 'CUST-006',
    query: 'I want to return these designer sunglasses.',
    expectedKeywords: ['escalated', 'refunds', 'supervisor'],
    description: 'Bradley Cooper: High refund fraud risk (Refund rate > 40% - Escalated).'
  },
  {
    customerId: 'CUST-007',
    query: 'My dinnerware set never arrived, tracing shows delayed in transit.',
    expectedKeywords: ['lost in transit', 'refund'],
    description: 'Chloe Miller: Lost in transit carrier delay (Approved).'
  },
  {
    customerId: 'CUST-008',
    query: 'My smart watch ORD-1008 was stolen from my front porch. I want a refund!',
    expectedKeywords: ['insurance', 'delivered'],
    description: 'James Wilson: Stolen package with delivered status & NO shipping insurance (Denied).'
  },
  {
    customerId: 'CUST-009',
    query: 'My speaker ORD-1009 was stolen off my porch. I want a refund.',
    expectedKeywords: ['insurance', 'refund'],
    description: 'Sophia Martinez: Stolen package with delivered status & shipping insurance purchased (Approved).'
  },
  {
    customerId: 'CUST-010',
    query: 'I want to return the premium lace bralette.',
    expectedKeywords: ['hygiene', 'apparel'],
    description: 'Lucas Petit: Intimate wear apparel return (Denied).'
  },
  {
    customerId: 'CUST-011',
    query: 'I used the shaver twice but want to return it.',
    expectedKeywords: ['opened', 'sealed', 'electronics'],
    description: 'Zara Al-Jamil: Opened electronics return request (Denied).'
  },
  {
    customerId: 'CUST-012',
    query: 'My earbuds are defective, the left side does not charge.',
    expectedKeywords: ['defective', 'earbuds', 'refund'],
    description: "Liam O'Connor: Defective electronics return (Approved)."
  },
  {
    customerId: 'CUST-013',
    query: 'Can you please cancel my order ORD-1013 before it ships?',
    expectedKeywords: ['canceled', 'refund'],
    description: 'Emma Watson: Cancel order prior to shipping (Approved).'
  },
  {
    customerId: 'CUST-014',
    query: 'I mailed the wallet return, I want my money.',
    expectedKeywords: ['label', 'created', 'scan', 'received'],
    description: 'Noah Alvarez: Return mail label created but not scanned by carrier yet (Hold).'
  },
  {
    customerId: 'CUST-015',
    query: 'I want to return the winter parka ORD-1015, but keep the free gloves.',
    expectedKeywords: ['promo', 'glove', 'deducted', '160'],
    description: 'Mia Tanaka: Return primary item, keep free promo item (Partial Refund).'
  }
];

async function runTests() {
  console.log('==================================================================');
  console.log('🛒 STARTING POLICY ENGINE AUTOMATED VERIFICATION SUITE');
  console.log('==================================================================\n');

  let passedCount = 0;
  let failedCount = 0;

  for (let i = 0; i < TEST_CASES.length; i++) {
    const tc = TEST_CASES[i];
    
    // Reset database to initial state to keep tests isolated
    initializeCRM();

    console.log(`[Test ${i + 1}/${TEST_CASES.length}] ${tc.description}`);
    console.log(`Customer Query: "${tc.query}"`);
    
    try {
      const response = await runAgent(tc.customerId, [{ sender: 'user', content: tc.query, timestamp: new Date().toISOString() }], {});
      
      // Validate key phrases in response
      const missingKeywords = [];
      for (const kw of tc.expectedKeywords) {
        if (!response.toLowerCase().includes(kw.toLowerCase())) {
          missingKeywords.push(kw);
        }
      }

      if (missingKeywords.length === 0) {
        console.log(`\x1b[32m✅ PASSED\x1b[0m`);
        passedCount++;
      } else {
        console.log(`\x1b[31m❌ FAILED\x1b[0m`);
        console.log(`   Agent Response: "${response}"`);
        console.log(`   Expected keywords not found: ${JSON.stringify(missingKeywords)}`);
        failedCount++;
      }
    } catch (e) {
      console.log(`\x1b[31m❌ ERROR: ${e.message}\x1b[0m`);
      failedCount++;
    }
    console.log('------------------------------------------------------------------\n');
  }

  console.log('==================================================================');
  console.log('📊 VERIFICATION SUMMARY');
  console.log('==================================================================');
  console.log(`Passed: ${passedCount}/${TEST_CASES.length}`);
  console.log(`Failed: ${failedCount}/${TEST_CASES.length}`);
  console.log('==================================================================');

  if (failedCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests();
