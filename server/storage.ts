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
import { eq, and, desc, sql, count, inArray, notInArray } from "drizzle-orm";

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
  
  // Availability operations
  getAvailableReservationTimes(locationId: string, dateStr: string, partySize: number): Promise<Array<{ time: string; available: boolean; mealPeriod: string; availableTableIds?: string[] }>>;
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
    // Normalize reservation time to ensure consistent format
    if (reservationData.reservationTime) {
      reservationData.reservationTime = this.normalizeTime(reservationData.reservationTime);
    }
    
    const [reservation] = await db
      .insert(reservations)
      .values(reservationData)
      .returning();
    return reservation;
  }

  private normalizeTime(time: string): string {
    const hhmmMatch = time.match(/^([0-1]?[0-9]|2[0-3]):([0-5][0-9])$/);
    if (hhmmMatch) {
      const hours = parseInt(hhmmMatch[1]).toString().padStart(2, '0');
      return `${hours}:${hhmmMatch[2]}`;
    }
    throw new Error(`Invalid time format: ${time}. Expected HH:MM format.`);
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

  // Availability operations
  async getAvailableReservationTimes(
    locationId: string,
    dateStr: string,
    partySize: number
  ): Promise<Array<{ time: string; available: boolean; mealPeriod: string; availableTableIds?: string[] }>> {
    const date = new Date(dateStr);
    const dayOfWeek = date.getDay();

    // Get all tables for this location
    const tables = await this.getLocationTablesByLocation(locationId);
    const activeTables = tables.filter(t => t.isActive);

    // Issue 3: Short-circuit if no tables configured
    if (activeTables.length === 0) {
      return [];
    }

    // Get turn time settings for this location
    const turnTimesList = await this.getTurnTimeSettingsByLocation(locationId);
    const activeTurnTimes = turnTimesList.filter(tt => tt.isActive);

    // Issue 3: Short-circuit if no turn time settings configured
    if (activeTurnTimes.length === 0) {
      return [];
    }

    // Get meal periods for this location
    const periods = await this.getMealPeriodsByLocation(locationId);
    const activePeriods = periods.filter(p => p.isActive);

    if (activePeriods.length === 0) {
      return [];
    }

    // Get all operating hours for these meal periods
    const allOperatingHours = await db
      .select()
      .from(operatingHours)
      .where(inArray(operatingHours.mealPeriodId, activePeriods.map(p => p.id)));

    // Get flow controls for this location
    const flowControlsList = await this.getFlowControlsByLocation(locationId);
    const activeFlowControls = flowControlsList.filter(fc => fc.isActive);

    // Get all reservations for this date at this location (exclude cancelled)
    const existingReservations = await db
      .select()
      .from(reservations)
      .where(
        and(
          eq(reservations.locationId, locationId),
          sql`DATE(${reservations.reservationDate}) = ${dateStr}`,
          notInArray(reservations.status, ['cancelled'])
        )
      );

    const availableSlots: Array<{ time: string; available: boolean; mealPeriod: string; availableTableIds?: string[] }> = [];

    // Process each meal period
    for (const period of activePeriods) {
      // Check if this meal period is open on this day of week
      const operatingHoursForPeriod = allOperatingHours.filter(
        oh => oh.mealPeriodId === period.id && oh.dayOfWeek === dayOfWeek && oh.isOpen
      );

      let slots: string[] = [];

      if (operatingHoursForPeriod.length === 0) {
        // No specific operating hours for this day - use meal period defaults
        slots.push(...this.generateTimeSlots(period.startTime, period.endTime));
      } else {
        // Operating hours only indicate which days are open (they don't have start/end times)
        // Use the meal period's times for all open days
        slots.push(...this.generateTimeSlots(period.startTime, period.endTime));
      }

      // Check availability for each generated time slot
      for (const timeSlot of slots) {
        const availabilityResult = this.isTimeSlotAvailable(
          timeSlot,
          dateStr,
          partySize,
          period,
          activeFlowControls,
          activeTurnTimes,
          activeTables,
          existingReservations
        );

        availableSlots.push({
          time: timeSlot,
          available: availabilityResult.available,
          mealPeriod: period.name,
          availableTableIds: availabilityResult.available ? availabilityResult.availableTableIds : undefined,
        });
      }
    }

    return availableSlots;
  }

  private generateTimeSlots(startTime: string, endTime: string): string[] {
    const slots: string[] = [];
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);

    const startMinutes = startHour * 60 + startMinute;
    const endMinutes = endHour * 60 + endMinute;

    for (let minutes = startMinutes; minutes < endMinutes; minutes += 15) {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      slots.push(`${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`);
    }

    return slots;
  }

  private isTimeSlotAvailable(
    timeSlot: string,
    dateStr: string,
    partySize: number,
    mealPeriod: MealPeriod,
    flowControls: FlowControl[],
    turnTimes: TurnTimeSettings[],
    tables: LocationTable[],
    existingReservations: Reservation[]
  ): { available: boolean; availableTableIds: string[] } {
    // Issue 2: Get ALL applicable flow controls (not just first one)
    const applicableFlowControls = flowControls.filter(
      fc => !fc.mealPeriodId || fc.mealPeriodId === mealPeriod.id
    );

    if (applicableFlowControls.length > 0) {
      // Issue 2: Apply the MOST RESTRICTIVE limit (minimum)
      const minIntervalLimit = Math.min(...applicableFlowControls.map(fc => fc.maxCoversPerInterval));
      
      // Get the most restrictive daily limit (only from controls that have one set)
      const controlsWithDailyLimit = applicableFlowControls.filter(fc => fc.maxDailyCovers !== null);
      const minDailyLimit = controlsWithDailyLimit.length > 0 
        ? Math.min(...controlsWithDailyLimit.map(fc => fc.maxDailyCovers!))
        : null;

      // Use the most restrictive interval minutes for checking overlaps
      const minIntervalMinutes = Math.min(...applicableFlowControls.map(fc => fc.intervalMinutes));
      
      // Check interval covers using rolling window
      const intervalStart = timeSlot;
      const intervalEnd = this.addMinutes(timeSlot, minIntervalMinutes);
      const intervalStartMinutes = this.timeToMinutes(intervalStart);
      const intervalEndMinutes = this.timeToMinutes(intervalEnd);
      
      const coversInInterval = existingReservations.reduce((total, res) => {
        if (res.reservationTime) {
          // Calculate the end time of this existing reservation
          const resTurnTime = this.getTurnTimeForPartySize(
            res.partySize || 2,
            mealPeriod.id,
            turnTimes
          );
          const resEndTime = this.addMinutes(res.reservationTime, resTurnTime);
          const resStartMinutes = this.timeToMinutes(res.reservationTime);
          const resEndMinutes = this.timeToMinutes(resEndTime);
          
          // Check if reservation overlaps with the interval
          if (resStartMinutes < intervalEndMinutes && resEndMinutes > intervalStartMinutes) {
            return total + (res.partySize || 0);
          }
        }
        return total;
      }, 0);

      if (coversInInterval + partySize > minIntervalLimit) {
        return { available: false, availableTableIds: [] };
      }

      // Check daily covers if set
      if (minDailyLimit !== null) {
        const totalDailyCovers = existingReservations.reduce(
          (total, res) => total + (res.partySize || 0),
          0
        );

        if (totalDailyCovers + partySize > minDailyLimit) {
          return { available: false, availableTableIds: [] };
        }
      }
    }

    // Issue 1: Check table availability and collect available table IDs
    const turnTime = this.getTurnTimeForPartySize(partySize, mealPeriod.id, turnTimes);
    
    // Find suitable tables (single or combination)
    const suitableTables = this.findSuitableTables(partySize, tables);
    
    if (suitableTables.length === 0) {
      return { available: false, availableTableIds: [] };
    }

    // Issue 1: Collect all available table options
    const availableTableIds: string[] = [];
    
    for (const tableOption of suitableTables) {
      if (this.isTableOptionAvailable(tableOption, timeSlot, turnTime, existingReservations, turnTimes, mealPeriod.id)) {
        // For single tables, add the table ID
        // For combinations, add the first table ID (we'll assign this one and it implies the combination)
        availableTableIds.push(tableOption[0].id);
      }
    }

    if (availableTableIds.length === 0) {
      return { available: false, availableTableIds: [] };
    }

    return { available: true, availableTableIds };
  }

  private addMinutes(time: string, minutes: number): string {
    const [hours, mins] = time.split(':').map(Number);
    const totalMinutes = hours * 60 + mins + minutes;
    const newHours = Math.floor(totalMinutes / 60);
    const newMins = totalMinutes % 60;
    return `${newHours.toString().padStart(2, '0')}:${newMins.toString().padStart(2, '0')}`;
  }

  private timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private getTurnTimeForPartySize(
    partySize: number,
    mealPeriodId: string,
    turnTimes: TurnTimeSettings[]
  ): number {
    // Find matching turn time setting
    const setting = turnTimes.find(
      tt =>
        (!tt.mealPeriodId || tt.mealPeriodId === mealPeriodId) &&
        partySize >= tt.minPartySize &&
        partySize <= tt.maxPartySize
    );

    return setting?.durationMinutes || 90; // Default to 90 minutes
  }

  /**
   * Find suitable tables for a given party size.
   * 
   * MVP LIMITATION: This implementation only returns single-table options.
   * Table combinations are disabled to prevent double-booking issues where
   * overlapping combinations could allow the same table to be booked multiple times.
   * 
   * FUTURE ENHANCEMENT: Add proper table combination tracking with:
   * - Combination tracking in database to ensure atomic assignment
   * - Advisory locks to prevent race conditions during combination booking
   * - Proper validation that all tables in a combination remain available
   */
  private findSuitableTables(
    partySize: number,
    tables: LocationTable[]
  ): Array<LocationTable[]> {
    const suitableOptions: Array<LocationTable[]> = [];

    // Only return single tables that can accommodate the party size
    for (const table of tables) {
      if (partySize >= table.minCapacity && partySize <= table.maxCapacity) {
        suitableOptions.push([table]);
      }
    }

    // TABLE COMBINATIONS DISABLED FOR MVP
    // The following logic for table combinations has been commented out to prevent
    // double-booking issues. It will be re-enabled in a future version with proper
    // tracking and atomic assignment.
    //
    // for (const table of tables) {
    //   if (table.combinableWith && table.combinableWith.length > 0) {
    //     for (const otherTableId of table.combinableWith) {
    //       const otherTable = tables.find(t => t.id === otherTableId);
    //       if (otherTable) {
    //         const combinedMin = table.minCapacity + otherTable.minCapacity;
    //         const combinedMax = table.maxCapacity + otherTable.maxCapacity;
    //         
    //         if (partySize >= combinedMin && partySize <= combinedMax) {
    //           const exists = suitableOptions.some(
    //             opt =>
    //               opt.length === 2 &&
    //               ((opt[0].id === table.id && opt[1].id === otherTable.id) ||
    //                (opt[0].id === otherTable.id && opt[1].id === table.id))
    //           );
    //           
    //           if (!exists) {
    //             suitableOptions.push([table, otherTable]);
    //           }
    //         }
    //       }
    //     }
    //   }
    // }

    return suitableOptions;
  }

  private isTableOptionAvailable(
    tableOption: LocationTable[],
    timeSlot: string,
    turnTime: number,
    existingReservations: Reservation[],
    turnTimeSettings: TurnTimeSettings[],
    mealPeriodId: string
  ): boolean {
    const requestedStart = timeSlot;
    const requestedEnd = this.addMinutes(timeSlot, turnTime);
    const requestedStartMinutes = this.timeToMinutes(requestedStart);
    const requestedEndMinutes = this.timeToMinutes(requestedEnd);

    // Check if all tables in this option are available
    for (const table of tableOption) {
      // Find reservations for this table
      const tableReservations = existingReservations.filter(
        res => res.tableId === table.id && res.reservationTime
      );

      // Check for conflicts
      for (const res of tableReservations) {
        if (!res.reservationTime) continue;

        const existingStart = res.reservationTime;
        // Calculate actual turn time based on the existing reservation's party size
        const resTurnTime = this.getTurnTimeForPartySize(
          res.partySize || 2, // Use actual party size from reservation
          mealPeriodId,
          turnTimeSettings
        );
        const existingEnd = this.addMinutes(existingStart, resTurnTime);
        const existingStartMinutes = this.timeToMinutes(existingStart);
        const existingEndMinutes = this.timeToMinutes(existingEnd);

        // Check for overlap using numerical comparison
        if (
          (requestedStartMinutes >= existingStartMinutes && requestedStartMinutes < existingEndMinutes) ||
          (requestedEndMinutes > existingStartMinutes && requestedEndMinutes <= existingEndMinutes) ||
          (requestedStartMinutes <= existingStartMinutes && requestedEndMinutes >= existingEndMinutes)
        ) {
          return false;
        }
      }
    }

    return true;
  }
}

export const storage = new DatabaseStorage();
