import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

async function seedFlowSettings() {
  console.log('🌱 Seeding flow control settings...');

  // Get the three dining locations
  const locations = await sql`SELECT id, name FROM locations WHERE name IN ('J''s', 'The Knoll', 'The Pavilion')`;
  
  if (locations.length === 0) {
    console.error('❌ No locations found! Please run seed-locations.ts first.');
    process.exit(1);
  }

  console.log(`✓ Found ${locations.length} locations`);

  // Track meal period IDs for each location
  const mealPeriodIds: Record<string, Record<string, string>> = {};

  // Create meal periods for each location
  for (const location of locations) {
    const locationName = location.name as string;
    const locationId = location.id as string;
    
    console.log(`\n📋 Setting up meal periods for ${locationName}...`);
    mealPeriodIds[locationId] = {};

    // Define meal periods (breakfast, lunch, dinner)
    const mealPeriods = [
      { name: 'breakfast', startTime: '07:00', endTime: '11:00' },
      { name: 'lunch', startTime: '11:00', endTime: '15:00' },
      { name: 'dinner', startTime: '17:00', endTime: '22:00' },
    ];

    for (const period of mealPeriods) {
      // Check if meal period already exists
      const existing = await sql`
        SELECT id FROM meal_periods 
        WHERE location_id = ${locationId} AND name = ${period.name}
      `;

      if (existing.length > 0) {
        mealPeriodIds[locationId][period.name] = existing[0].id as string;
        console.log(`  ✓ ${period.name} already exists (${period.startTime}-${period.endTime})`);
      } else {
        const result = await sql`
          INSERT INTO meal_periods (location_id, name, start_time, end_time, is_active)
          VALUES (${locationId}, ${period.name}, ${period.startTime}, ${period.endTime}, true)
          RETURNING id
        `;
        mealPeriodIds[locationId][period.name] = result[0].id as string;
        console.log(`  ✓ Created ${period.name} (${period.startTime}-${period.endTime})`);
      }
    }
  }

  // Create operating hours (days of week for each meal period)
  console.log('\n📅 Setting up operating hours...');
  for (const location of locations) {
    const locationId = location.id as string;
    const locationName = location.name as string;
    
    for (const [periodName, mealPeriodId] of Object.entries(mealPeriodIds[locationId])) {
      // Check if operating hours already exist for this meal period
      const existing = await sql`
        SELECT COUNT(*) as count FROM operating_hours 
        WHERE meal_period_id = ${mealPeriodId}
      `;

      if (existing[0].count > 0) {
        console.log(`  ✓ Operating hours already exist for ${locationName} ${periodName}`);
      } else {
        // Breakfast: weekdays only (Mon-Fri = 1-5)
        // Lunch: every day (Sun-Sat = 0-6)
        // Dinner: every day (Sun-Sat = 0-6)
        const daysOpen = periodName === 'breakfast' ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6];
        
        for (let day = 0; day <= 6; day++) {
          await sql`
            INSERT INTO operating_hours (meal_period_id, day_of_week, is_open)
            VALUES (${mealPeriodId}, ${day}, ${daysOpen.includes(day)})
          `;
        }
        console.log(`  ✓ Created operating hours for ${locationName} ${periodName}`);
      }
    }
  }

  // Create flow controls (pacing limits)
  console.log('\n⚡ Setting up flow controls...');
  for (const location of locations) {
    const locationId = location.id as string;
    const locationName = location.name as string;

    // Check if flow controls already exist
    const existing = await sql`
      SELECT COUNT(*) as count FROM flow_controls 
      WHERE location_id = ${locationId}
    `;

    if (existing[0].count > 0) {
      console.log(`  ✓ Flow controls already exist for ${locationName}`);
    } else {
      // Create flow controls for lunch (higher pacing) and dinner (moderate pacing)
      const lunchPeriodId = mealPeriodIds[locationId]['lunch'];
      const dinnerPeriodId = mealPeriodIds[locationId]['dinner'];

      // Lunch: max 30 covers per 15 minutes, 150 daily
      await sql`
        INSERT INTO flow_controls (
          location_id, meal_period_id, interval_minutes, 
          max_covers_per_interval, max_daily_covers, is_active
        )
        VALUES (${locationId}, ${lunchPeriodId}, 15, 30, 150, true)
      `;

      // Dinner: max 20 covers per 15 minutes, 120 daily
      await sql`
        INSERT INTO flow_controls (
          location_id, meal_period_id, interval_minutes, 
          max_covers_per_interval, max_daily_covers, is_active
        )
        VALUES (${locationId}, ${dinnerPeriodId}, 15, 20, 120, true)
      `;

      console.log(`  ✓ Created flow controls for ${locationName} (lunch: 30/15min, dinner: 20/15min)`);
    }
  }

  // Create turn time settings (dining duration by party size)
  console.log('\n⏱️  Setting up turn time settings...');
  for (const location of locations) {
    const locationId = location.id as string;
    const locationName = location.name as string;

    // Check if turn times already exist
    const existing = await sql`
      SELECT COUNT(*) as count FROM turn_time_settings 
      WHERE location_id = ${locationId}
    `;

    if (existing[0].count > 0) {
      console.log(`  ✓ Turn times already exist for ${locationName}`);
    } else {
      const lunchPeriodId = mealPeriodIds[locationId]['lunch'];
      const dinnerPeriodId = mealPeriodIds[locationId]['dinner'];

      // Lunch turn times (faster)
      const lunchTurnTimes = [
        { minSize: 1, maxSize: 2, duration: 60 },   // 1-2 people: 60 min
        { minSize: 3, maxSize: 4, duration: 75 },   // 3-4 people: 75 min
        { minSize: 5, maxSize: 8, duration: 90 },   // 5-8 people: 90 min
      ];

      // Dinner turn times (slower)
      const dinnerTurnTimes = [
        { minSize: 1, maxSize: 2, duration: 90 },   // 1-2 people: 90 min
        { minSize: 3, maxSize: 4, duration: 105 },  // 3-4 people: 105 min
        { minSize: 5, maxSize: 8, duration: 120 },  // 5-8 people: 120 min
      ];

      for (const turnTime of lunchTurnTimes) {
        await sql`
          INSERT INTO turn_time_settings (
            location_id, meal_period_id, min_party_size, 
            max_party_size, duration_minutes, is_active
          )
          VALUES (
            ${locationId}, ${lunchPeriodId}, ${turnTime.minSize}, 
            ${turnTime.maxSize}, ${turnTime.duration}, true
          )
        `;
      }

      for (const turnTime of dinnerTurnTimes) {
        await sql`
          INSERT INTO turn_time_settings (
            location_id, meal_period_id, min_party_size, 
            max_party_size, duration_minutes, is_active
          )
          VALUES (
            ${locationId}, ${dinnerPeriodId}, ${turnTime.minSize}, 
            ${turnTime.maxSize}, ${turnTime.duration}, true
          )
        `;
      }

      console.log(`  ✓ Created turn times for ${locationName} (lunch: 60-90min, dinner: 90-120min)`);
    }
  }

  console.log('\n✅ Flow control settings seeding complete!');
  console.log('\nSummary:');
  console.log('  • Meal periods: breakfast (7-11am), lunch (11am-3pm), dinner (5-10pm)');
  console.log('  • Operating hours: breakfast weekdays, lunch/dinner daily');
  console.log('  • Flow controls: lunch 30/15min, dinner 20/15min');
  console.log('  • Turn times: lunch 60-90min, dinner 90-120min');
}

seedFlowSettings().catch((error) => {
  console.error('❌ Error seeding flow settings:', error);
  process.exit(1);
});
