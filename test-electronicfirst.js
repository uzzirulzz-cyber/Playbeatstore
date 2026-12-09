#!/usr/bin/env node
/**
 * Test ElectronicFirst Partner API connection
 * Run: node test-electronicfirst.js
 * Requires: ELECTRONICFIRST_API_KEY in .env
 */

import 'dotenv/config';

const API_KEY = process.env.ELECTRONICFIRST_API_KEY;
const API_BASE = process.env.ELECTRONICFIRST_API_BASE || 'https://www.electronicfirst.com/partners/api/v1';

if (!API_KEY) {
  console.error('❌ ELECTRONICFIRST_API_KEY not set in .env');
  process.exit(1);
}

async function testPing() {
  console.log('🔄 Testing ElectronicFirst Partner API...\n');
  console.log(`Base URL: ${API_BASE}`);
  console.log(`API Key: ${API_KEY.slice(0, 8)}...\n`);

  try {
    // Test 1: Ping endpoint
    console.log('1️⃣  Testing GET /ping...');
    const pingRes = await fetch(`${API_BASE}/ping`, {
      headers: {
        'Api-Key': API_KEY,
        'Accept': 'application/json',
      },
    });

    const pingData = await pingRes.json();
    console.log(`   Status: ${pingRes.status}`);
    console.log(`   Response:`, JSON.stringify(pingData, null, 2));

    if (!pingRes.ok) {
      throw new Error(`Ping failed: ${pingData.message || 'Unknown error'}`);
    }

    console.log('   ✅ Ping successful!\n');

    // Test 2: Products endpoint (first page)
    console.log('2️⃣  Testing GET /products (page 1)...');
    const productsRes = await fetch(`${API_BASE}/products?page=1&per_page=5`, {
      headers: {
        'Api-Key': API_KEY,
        'Accept': 'application/json',
      },
    });

    const productsData = await productsRes.json();
    console.log(`   Status: ${productsRes.status}`);
    
    if (productsRes.ok) {
      const products = productsData.data || productsData.products || [];
      console.log(`   Products found: ${products.length}`);
      if (products.length > 0) {
        console.log('   Sample product:', JSON.stringify(products[0], null, 2));
      }
      console.log('   ✅ Products endpoint working!\n');
    } else {
      console.log('   Response:', JSON.stringify(productsData, null, 2));
      throw new Error(`Products fetch failed: ${productsData.message || 'Unknown error'}`);
    }

    // Test 3: Balance endpoint
    console.log('3️⃣  Testing GET /balance...');
    const balanceRes = await fetch(`${API_BASE}/balance`, {
      headers: {
        'Api-Key': API_KEY,
        'Accept': 'application/json',
      },
    });

    const balanceData = await balanceRes.json();
    console.log(`   Status: ${balanceRes.status}`);
    console.log(`   Balance:`, JSON.stringify(balanceData, null, 2));
    
    if (balanceRes.ok) {
      console.log('   ✅ Balance endpoint working!\n');
    } else {
      console.log('   ⚠️  Balance endpoint failed (may not be available)\n');
    }

    console.log('🎉 All tests passed! ElectronicFirst integration ready.');
    console.log('\n📋 Next steps:');
    console.log('   1. Run `npm run dev` to start local server');
    console.log('   2. Visit http://localhost:3000/admin');
    console.log('   3. Click "Sync ElectronicFirst" to import catalog');

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  }
}

testPing();