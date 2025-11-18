import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

async function seedLocationsAndTables() {
  console.log('🌱 Seeding locations and tables...');

  // Create the three dining locations
  const locations = [
    { name: "J's", description: "Fine dining restaurant", address: "" },
    { name: "The Knoll", description: "Casual dining venue", address: "" },
    { name: "The Pavilion", description: "Outdoor dining space", address: "" },
  ];

  const locationIds: Record<string, string> = {};

  for (const location of locations) {
    // Try to get existing location first
    const existing = await sql`SELECT id FROM locations WHERE name = ${location.name}`;
    
    if (existing.length > 0) {
      locationIds[location.name] = existing[0].id as string;
      console.log(`✓ Location already exists: ${location.name}`);
    } else {
      const result = await sql`
        INSERT INTO locations (name, description, address, is_active)
        VALUES (${location.name}, ${location.description}, ${location.address}, true)
        RETURNING id
      `;
      locationIds[location.name] = result[0].id as string;
      console.log(`✓ Created location: ${location.name}`);
    }
  }

  // Create or update tables for each location (idempotent)
  // Table 1: 2-4 people
  // Table 2: 3-6 people
  // Table 3: 1-2 people
  // Tables 2 and 3 can be combined for up to 8 people

  for (const [locationName, locationId] of Object.entries(locationIds)) {
    console.log(`\n📋 Setting up tables for ${locationName}...`);
    
    // Check if tables already exist for this location
    const existingTables = await sql`
      SELECT id, table_label FROM location_tables 
      WHERE location_id = ${locationId}
      ORDER BY table_label
    `;

    const tableIds: Record<string, string> = {};

    // Create Table 1 if it doesn't exist
    const table1Existing = existingTables.find(t => t.table_label === '1');
    if (table1Existing) {
      tableIds['1'] = table1Existing.id as string;
      console.log(`  ✓ Table 1 already exists (2-4 people)`);
    } else {
      const table1 = await sql`
        INSERT INTO location_tables (location_id, table_label, min_capacity, max_capacity, is_active)
        VALUES (${locationId}, '1', 2, 4, true)
        RETURNING id
      `;
      tableIds['1'] = table1[0].id as string;
      console.log(`  ✓ Table 1 created (2-4 people)`);
    }

    // Create Table 2 if it doesn't exist
    const table2Existing = existingTables.find(t => t.table_label === '2');
    if (table2Existing) {
      tableIds['2'] = table2Existing.id as string;
      console.log(`  ✓ Table 2 already exists (3-6 people)`);
    } else {
      const table2 = await sql`
        INSERT INTO location_tables (location_id, table_label, min_capacity, max_capacity, is_active)
        VALUES (${locationId}, '2', 3, 6, true)
        RETURNING id
      `;
      tableIds['2'] = table2[0].id as string;
      console.log(`  ✓ Table 2 created (3-6 people)`);
    }

    // Create Table 3 if it doesn't exist
    const table3Existing = existingTables.find(t => t.table_label === '3');
    if (table3Existing) {
      tableIds['3'] = table3Existing.id as string;
      console.log(`  ✓ Table 3 already exists (1-2 people)`);
    } else {
      const table3 = await sql`
        INSERT INTO location_tables (location_id, table_label, min_capacity, max_capacity, is_active)
        VALUES (${locationId}, '3', 1, 2, true)
        RETURNING id
      `;
      tableIds['3'] = table3[0].id as string;
      console.log(`  ✓ Table 3 created (1-2 people)`);
    }

    // Set tables 2 and 3 as combinable (update regardless to ensure consistency)
    if (tableIds['2'] && tableIds['3']) {
      await sql`
        UPDATE location_tables 
        SET combinable_with = ARRAY[${tableIds['3']}]::text[]
        WHERE id = ${tableIds['2']}
      `;

      await sql`
        UPDATE location_tables 
        SET combinable_with = ARRAY[${tableIds['2']}]::text[]
        WHERE id = ${tableIds['3']}
      `;
      
      console.log(`  ✓ Tables 2+3 marked as combinable (up to 8 people together)`);
    }
  }

  console.log('\n✅ Seeding complete!');
}

seedLocationsAndTables().catch((error) => {
  console.error('❌ Error seeding data:', error);
  process.exit(1);
});
