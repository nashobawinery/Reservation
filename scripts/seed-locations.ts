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
    const result = await sql`
      INSERT INTO locations (name, description, address, is_active)
      VALUES (${location.name}, ${location.description}, ${location.address}, true)
      ON CONFLICT DO NOTHING
      RETURNING id
    `;
    
    if (result.length > 0) {
      locationIds[location.name] = result[0].id as string;
      console.log(`✓ Created location: ${location.name}`);
    } else {
      // Location already exists, fetch its ID
      const existing = await sql`SELECT id FROM locations WHERE name = ${location.name}`;
      if (existing.length > 0) {
        locationIds[location.name] = existing[0].id as string;
        console.log(`✓ Location already exists: ${location.name}`);
      }
    }
  }

  // Create tables for each location
  // Table 1: 2-4 people
  // Table 2: 3-6 people
  // Table 3: 1-2 people
  // Tables 2 and 3 can be combined for up to 8 people

  for (const [locationName, locationId] of Object.entries(locationIds)) {
    console.log(`\n📋 Creating tables for ${locationName}...`);
    
    // Create Table 1
    const table1 = await sql`
      INSERT INTO location_tables (location_id, table_label, min_capacity, max_capacity, is_active)
      VALUES (${locationId}, '1', 2, 4, true)
      RETURNING id
    `;
    console.log(`  ✓ Table 1 (2-4 people)`);

    // Create Table 2
    const table2 = await sql`
      INSERT INTO location_tables (location_id, table_label, min_capacity, max_capacity, is_active)
      VALUES (${locationId}, '2', 3, 6, true)
      RETURNING id
    `;
    console.log(`  ✓ Table 2 (3-6 people)`);

    // Create Table 3
    const table3 = await sql`
      INSERT INTO location_tables (location_id, table_label, min_capacity, max_capacity, is_active)
      VALUES (${locationId}, '3', 1, 2, true)
      RETURNING id
    `;
    console.log(`  ✓ Table 3 (1-2 people)`);

    // Set tables 2 and 3 as combinable
    if (table2.length > 0 && table3.length > 0) {
      const table2Id = table2[0].id as string;
      const table3Id = table3[0].id as string;

      await sql`
        UPDATE location_tables 
        SET combinable_with = ARRAY[${table3Id}]::text[]
        WHERE id = ${table2Id}
      `;

      await sql`
        UPDATE location_tables 
        SET combinable_with = ARRAY[${table2Id}]::text[]
        WHERE id = ${table3Id}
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
