import {
  users,
  experiences,
  timeSlots,
  reservations,
  locations,
  locationTables,
  siteSettings,
  mealPeriods,
  operatingHours,
  flowControls,
  turnTimeSettings,
  type User,
  type UpsertUser,
  type Experience,
  type InsertExperience,
  type TimeSlot,
  type InsertTimeSlot,
  type Reservation,
  type InsertReservation,
  type Location,
  type InsertLocation,
  type LocationTable,
  type InsertLocationTable,
  type SiteSettings,
  type InsertSiteSettings,
  type MealPeriod,
  type InsertMealPeriod,
  type OperatingHours,
  type InsertOperatingHours,
  type FlowControl,
  type InsertFlowControl,
  type TurnTimeSettings,
  type InsertTurnTimeSettings,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, count, inArray } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Site settings operations
  getSiteSettings(): Promise<SiteSettings>;
  updateSiteSettings(settings: Partial<InsertSiteSettings>): Promise<SiteSettings>;
  
  // Location operations
  getLocations(): Promise<Location[]>;
  getLocation(id: string): Promise<Location | undefined>;
  createLocation(location: InsertLocation): Promise<Location>;
  updateLocation(id: string, location: Partial<InsertLocation>): Promise<Location | undefined>;
  deleteLocation(id: string): Promise<void>;
  
  // Location table operations
  getLocationTablesByLocation(locationId: string): Promise<LocationTable[]>;
  getAllLocationTables(): Promise<LocationTable[]>;
  getLocationTable(id: string): Promise<LocationTable | undefined>;
  createLocationTable(table: InsertLocationTable): Promise<LocationTable>;
  updateLocationTable(id: string, table: Partial<InsertLocationTable>): Promise<LocationTable | undefined>;
  deleteLocationTable(id: string): Promise<void>;
  
  // Experience operations
  getExperiences(): Promise<Experience[]>;
  getExperience(id: string): Promise<Experience | undefined>;
  createExperience(experience: InsertExperience): Promise<Experience>;
  updateExperience(id: string, experience: Partial<InsertExperience>): Promise<Experience | undefined>;
  deleteExperience(id: string): Promise<void>;
  
  // Time slot operations
  getTimeSlotsByExperience(experienceId: string): Promise<TimeSlot[]>;
  getTimeSlot(id: string): Promise<TimeSlot | undefined>;
  getTimeSlotAvailability(timeSlotId: string, dateStr: string): Promise<{ capacity: number; booked: number; available: number }>;
  createTimeSlot(timeSlot: InsertTimeSlot): Promise<TimeSlot>;
  createMultipleTimeSlots(timeSlots: InsertTimeSlot[]): Promise<TimeSlot[]>;
  
  // Reservation operations
  getReservations(): Promise<Reservation[]>;
  getReservation(id: string): Promise<Reservation | undefined>;
  createReservation(reservation: InsertReservation): Promise<Reservation>;
  updateReservation(id: string, updates: Partial<InsertReservation>): Promise<Reservation | undefined>;
  
  // Meal period operations
  getMealPeriodsByLocation(locationId: string): Promise<MealPeriod[]>;
  getAllMealPeriods(): Promise<MealPeriod[]>;
  getMealPeriod(id: string): Promise<MealPeriod | undefined>;
  createMealPeriod(mealPeriod: InsertMealPeriod): Promise<MealPeriod>;
  updateMealPeriod(id: string, mealPeriod: Partial<InsertMealPeriod>): Promise<MealPeriod | undefined>;
  deleteMealPeriod(id: string): Promise<void>;
  
  // Operating hours operations
  getOperatingHoursByMealPeriod(mealPeriodId: string): Promise<OperatingHours[]>;
  getAllOperatingHours(): Promise<OperatingHours[]>;
  createOperatingHours(hours: InsertOperatingHours): Promise<OperatingHours>;
  createMultipleOperatingHours(hours: InsertOperatingHours[]): Promise<OperatingHours[]>;
  updateOperatingHours(id: string, hours: Partial<InsertOperatingHours>): Promise<OperatingHours | undefined>;
  deleteOperatingHours(id: string): Promise<void>;
  
  // Flow control operations
  getFlowControlsByLocation(locationId: string): Promise<FlowControl[]>;
  getAllFlowControls(): Promise<FlowControl[]>;
  getFlowControl(id: string): Promise<FlowControl | undefined>;
  createFlowControl(flowControl: InsertFlowControl): Promise<FlowControl>;
  updateFlowControl(id: string, flowControl: Partial<InsertFlowControl>): Promise<FlowControl | undefined>;
  deleteFlowControl(id: string): Promise<void>;
  
  // Turn time settings operations
  getTurnTimeSettingsByLocation(locationId: string): Promise<TurnTimeSettings[]>;
  getAllTurnTimeSettings(): Promise<TurnTimeSettings[]>;
  getTurnTimeSettings(id: string): Promise<TurnTimeSettings | undefined>;
  createTurnTimeSettings(settings: InsertTurnTimeSettings): Promise<TurnTimeSettings>;
  updateTurnTimeSettings(id: string, settings: Partial<InsertTurnTimeSettings>): Promise<TurnTimeSettings | undefined>;
  deleteTurnTimeSettings(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.email,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Site settings operations
  async getSiteSettings(): Promise<SiteSettings> {
    const [settings] = await db.select().from(siteSettings).limit(1);
    
    // If no settings exist, create default settings
    if (!settings) {
      const [newSettings] = await db
        .insert(siteSettings)
        .values({
          headerTitle: "Nashoba Valley Winery",
          headerSubtitle: "Experience the finest wines and dining",
          headerImageUrl: null,
        })
        .returning();
      return newSettings;
    }
    
    return settings;
  }

  async updateSiteSettings(updates: Partial<InsertSiteSettings>): Promise<SiteSettings> {
    // Get the current settings (or create if not exists)
    const currentSettings = await this.getSiteSettings();
    
    // Update the settings
    const [updatedSettings] = await db
      .update(siteSettings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(siteSettings.id, currentSettings.id))
      .returning();
    
    return updatedSettings;
  }

  // Location operations
  async getLocations(): Promise<Location[]> {
    return await db.select().from(locations).orderBy(locations.name);
  }

  async getLocation(id: string): Promise<Location | undefined> {
    const [location] = await db.select().from(locations).where(eq(locations.id, id));
    return location;
  }

  async createLocation(locationData: InsertLocation): Promise<Location> {
    const [location] = await db
      .insert(locations)
      .values(locationData)
      .returning();
    return location;
  }

  async updateLocation(id: string, updates: Partial<InsertLocation>): Promise<Location | undefined> {
    const [location] = await db
      .update(locations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(locations.id, id))
      .returning();
    return location;
  }

  async deleteLocation(id: string): Promise<void> {
    await db.delete(locations).where(eq(locations.id, id));
  }

  // Location table operations
  async getLocationTablesByLocation(locationId: string): Promise<LocationTable[]> {
    return await db
      .select()
      .from(locationTables)
      .where(eq(locationTables.locationId, locationId))
      .orderBy(locationTables.tableLabel);
  }

  async getAllLocationTables(): Promise<LocationTable[]> {
    return await db.select().from(locationTables).orderBy(locationTables.tableLabel);
  }

  async getLocationTable(id: string): Promise<LocationTable | undefined> {
    const [table] = await db.select().from(locationTables).where(eq(locationTables.id, id));
    return table;
  }

  async createLocationTable(tableData: InsertLocationTable): Promise<LocationTable> {
    const [table] = await db
      .insert(locationTables)
      .values(tableData)
      .returning();
    return table;
  }

  async updateLocationTable(id: string, updates: Partial<InsertLocationTable>): Promise<LocationTable | undefined> {
    const [table] = await db
      .update(locationTables)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(locationTables.id, id))
      .returning();
    return table;
  }

  async deleteLocationTable(id: string): Promise<void> {
    await db.delete(locationTables).where(eq(locationTables.id, id));
  }

  // Experience operations
  async getExperiences(): Promise<Experience[]> {
    return await db.select().from(experiences).orderBy(experiences.displayOrder, experiences.name);
  }

  async getExperience(id: string): Promise<Experience | undefined> {
    const [experience] = await db.select().from(experiences).where(eq(experiences.id, id));
    return experience;
  }

  async createExperience(experienceData: InsertExperience): Promise<Experience> {
    const [experience] = await db
      .insert(experiences)
      .values(experienceData)
      .returning();
    return experience;
  }

  async updateExperience(id: string, updates: Partial<InsertExperience>): Promise<Experience | undefined> {
    const [experience] = await db
      .update(experiences)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(experiences.id, id))
      .returning();
    return experience;
  }

  async deleteExperience(id: string): Promise<void> {
    await db.delete(experiences).where(eq(experiences.id, id));
  }

  // Time slot operations
  async getTimeSlotsByExperience(experienceId: string): Promise<TimeSlot[]> {
    return await db
      .select()
      .from(timeSlots)
      .where(eq(timeSlots.experienceId, experienceId))
      .orderBy(timeSlots.dayOfWeek, timeSlots.time);
  }

  async getTimeSlot(id: string): Promise<TimeSlot | undefined> {
    const [timeSlot] = await db.select().from(timeSlots).where(eq(timeSlots.id, id));
    return timeSlot;
  }

  async getTimeSlotAvailability(timeSlotId: string, dateStr: string): Promise<{ capacity: number; booked: number; available: number }> {
    const timeSlot = await this.getTimeSlot(timeSlotId);
    if (!timeSlot) {
      return { capacity: 0, booked: 0, available: 0 };
    }

    // Use date string directly to avoid timezone issues
    const result = await db
      .select({ 
        totalTickets: sql<number>`COALESCE(SUM(${reservations.ticketQuantity}), 0)` 
      })
      .from(reservations)
      .where(
        and(
          eq(reservations.timeSlotId, timeSlotId),
          sql`DATE(${reservations.reservationDate}) = ${dateStr}`,
          inArray(reservations.status, ['pending', 'confirmed']) // count both pending and confirmed
        )
      );

    const booked = Number(result[0]?.totalTickets || 0);
    const available = Math.max(0, timeSlot.capacity - booked);

    return {
      capacity: timeSlot.capacity,
      booked,
      available,
    };
  }

  async createTimeSlot(timeSlotData: InsertTimeSlot): Promise<TimeSlot> {
    const [timeSlot] = await db
      .insert(timeSlots)
      .values(timeSlotData)
      .returning();
    return timeSlot;
  }

  async createMultipleTimeSlots(timeSlotsData: InsertTimeSlot[]): Promise<TimeSlot[]> {
    if (timeSlotsData.length === 0) return [];
    return await db
      .insert(timeSlots)
      .values(timeSlotsData)
      .returning();
  }

  // Reservation operations
  async getReservations(): Promise<Reservation[]> {
    return await db.select().from(reservations).orderBy(desc(reservations.createdAt));
  }

  async getReservation(id: string): Promise<Reservation | undefined> {
    const [reservation] = await db.select().from(reservations).where(eq(reservations.id, id));
    return reservation;
  }

  async createReservation(reservationData: InsertReservation): Promise<Reservation> {
    // For MVP, capacity is managed at the admin level when creating time slots
    // Future enhancement: Add real-time capacity checking based on reservationDate + reservationTime
    
    const [reservation] = await db
      .insert(reservations)
      .values(reservationData)
      .returning();
    return reservation;
  }

  async updateReservation(id: string, updates: Partial<InsertReservation>): Promise<Reservation | undefined> {
    const [reservation] = await db
      .update(reservations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(reservations.id, id))
      .returning();
    return reservation;
  }

  // Meal period operations
  async getMealPeriodsByLocation(locationId: string): Promise<MealPeriod[]> {
    return await db.select().from(mealPeriods).where(eq(mealPeriods.locationId, locationId));
  }

  async getAllMealPeriods(): Promise<MealPeriod[]> {
    return await db.select().from(mealPeriods);
  }

  async getMealPeriod(id: string): Promise<MealPeriod | undefined> {
    const [mealPeriod] = await db.select().from(mealPeriods).where(eq(mealPeriods.id, id));
    return mealPeriod;
  }

  async createMealPeriod(mealPeriodData: InsertMealPeriod): Promise<MealPeriod> {
    const [mealPeriod] = await db.insert(mealPeriods).values(mealPeriodData).returning();
    return mealPeriod;
  }

  async updateMealPeriod(id: string, mealPeriodData: Partial<InsertMealPeriod>): Promise<MealPeriod | undefined> {
    const [mealPeriod] = await db
      .update(mealPeriods)
      .set({ ...mealPeriodData, updatedAt: new Date() })
      .where(eq(mealPeriods.id, id))
      .returning();
    return mealPeriod;
  }

  async deleteMealPeriod(id: string): Promise<void> {
    await db.delete(mealPeriods).where(eq(mealPeriods.id, id));
  }

  // Operating hours operations
  async getOperatingHoursByMealPeriod(mealPeriodId: string): Promise<OperatingHours[]> {
    return await db.select().from(operatingHours).where(eq(operatingHours.mealPeriodId, mealPeriodId));
  }

  async getAllOperatingHours(): Promise<OperatingHours[]> {
    return await db.select().from(operatingHours);
  }

  async createOperatingHours(hoursData: InsertOperatingHours): Promise<OperatingHours> {
    const [hours] = await db.insert(operatingHours).values(hoursData).returning();
    return hours;
  }

  async createMultipleOperatingHours(hoursData: InsertOperatingHours[]): Promise<OperatingHours[]> {
    if (hoursData.length === 0) return [];
    return await db.insert(operatingHours).values(hoursData).returning();
  }

  async updateOperatingHours(id: string, hoursData: Partial<InsertOperatingHours>): Promise<OperatingHours | undefined> {
    const [hours] = await db
      .update(operatingHours)
      .set(hoursData)
      .where(eq(operatingHours.id, id))
      .returning();
    return hours;
  }

  async deleteOperatingHours(id: string): Promise<void> {
    await db.delete(operatingHours).where(eq(operatingHours.id, id));
  }

  // Flow control operations
  async getFlowControlsByLocation(locationId: string): Promise<FlowControl[]> {
    return await db.select().from(flowControls).where(eq(flowControls.locationId, locationId));
  }

  async getAllFlowControls(): Promise<FlowControl[]> {
    return await db.select().from(flowControls);
  }

  async getFlowControl(id: string): Promise<FlowControl | undefined> {
    const [flowControl] = await db.select().from(flowControls).where(eq(flowControls.id, id));
    return flowControl;
  }

  async createFlowControl(flowControlData: InsertFlowControl): Promise<FlowControl> {
    const [flowControl] = await db.insert(flowControls).values(flowControlData).returning();
    return flowControl;
  }

  async updateFlowControl(id: string, flowControlData: Partial<InsertFlowControl>): Promise<FlowControl | undefined> {
    const [flowControl] = await db
      .update(flowControls)
      .set({ ...flowControlData, updatedAt: new Date() })
      .where(eq(flowControls.id, id))
      .returning();
    return flowControl;
  }

  async deleteFlowControl(id: string): Promise<void> {
    await db.delete(flowControls).where(eq(flowControls.id, id));
  }

  // Turn time settings operations
  async getTurnTimeSettingsByLocation(locationId: string): Promise<TurnTimeSettings[]> {
    return await db.select().from(turnTimeSettings).where(eq(turnTimeSettings.locationId, locationId));
  }

  async getAllTurnTimeSettings(): Promise<TurnTimeSettings[]> {
    return await db.select().from(turnTimeSettings);
  }

  async getTurnTimeSettings(id: string): Promise<TurnTimeSettings | undefined> {
    const [settings] = await db.select().from(turnTimeSettings).where(eq(turnTimeSettings.id, id));
    return settings;
  }

  async createTurnTimeSettings(settingsData: InsertTurnTimeSettings): Promise<TurnTimeSettings> {
    const [settings] = await db.insert(turnTimeSettings).values(settingsData).returning();
    return settings;
  }

  async updateTurnTimeSettings(id: string, settingsData: Partial<InsertTurnTimeSettings>): Promise<TurnTimeSettings | undefined> {
    const [settings] = await db
      .update(turnTimeSettings)
      .set({ ...settingsData, updatedAt: new Date() })
      .where(eq(turnTimeSettings.id, id))
      .returning();
    return settings;
  }

  async deleteTurnTimeSettings(id: string): Promise<void> {
    await db.delete(turnTimeSettings).where(eq(turnTimeSettings.id, id));
  }
}

export const storage = new DatabaseStorage();
