import {
  users,
  experiences,
  timeSlots,
  reservations,
  locations,
  locationTables,
  siteSettings,
  footerLinks,
  mealPeriods,
  operatingHours,
  flowControls,
  turnTimeSettings,
  privateEvents,
  specialDates,
  customers,
  customerVisits,
  experienceDiscounts,
  clubs,
  clubExperienceDiscounts,
  type User,
  type UpsertUser,
  type Experience,
  type InsertExperience,
  type UpdateExperience,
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
  type FooterLink,
  type InsertFooterLink,
  type MealPeriod,
  type InsertMealPeriod,
  type OperatingHours,
  type InsertOperatingHours,
  type FlowControl,
  type InsertFlowControl,
  type TurnTimeSettings,
  type InsertTurnTimeSettings,
  type PrivateEvent,
  type InsertPrivateEvent,
  type SpecialDate,
  type InsertSpecialDate,
  type UpdateSpecialDate,
  type Customer,
  type InsertCustomer,
  type UpdateCustomer,
  type CustomerVisit,
  type InsertCustomerVisit,
  type ExperienceDiscount,
  type InsertExperienceDiscount,
  type UpdateExperienceDiscount,
  type Club,
  type InsertClub,
  type UpdateClub,
  type ClubExperienceDiscount,
  type InsertClubExperienceDiscount,
  type UpdateClubExperienceDiscount,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, count, inArray, notInArray } from "drizzle-orm";

// Custom error for table unavailability
export class TableUnavailableError extends Error {
  constructor(
    message: string,
    public invalidTableLabels: string[],
    public invalidTableIds: string[]
  ) {
    super(message);
    this.name = "TableUnavailableError";
  }
}

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserRole(id: string, role: string, isActive?: boolean): Promise<User | undefined>;
  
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
  toggleTablePause(id: string): Promise<LocationTable | undefined>;
  
  // Experience operations
  getExperiences(): Promise<Experience[]>;
  getExperience(id: string): Promise<Experience | undefined>;
  createExperience(experience: InsertExperience): Promise<Experience>;
  updateExperience(id: string, experience: UpdateExperience): Promise<Experience | undefined>;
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
  getReservationsByLocationAndDate(locationId: string, dateStr: string): Promise<Reservation[]>;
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
  getOperatingHoursByLocation(locationId: string): Promise<OperatingHours[]>;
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
  
  // Private events operations
  getPrivateEventsByLocation(locationId: string): Promise<PrivateEvent[]>;
  getPrivateEventsByDate(locationId: string, dateStr: string): Promise<PrivateEvent[]>;
  getAllPrivateEvents(): Promise<PrivateEvent[]>;
  getPrivateEvent(id: string): Promise<PrivateEvent | undefined>;
  createPrivateEvent(event: InsertPrivateEvent): Promise<PrivateEvent>;
  updatePrivateEvent(id: string, event: Partial<InsertPrivateEvent>): Promise<PrivateEvent | undefined>;
  deletePrivateEvent(id: string): Promise<void>;
  
  // Special dates operations
  getSpecialDatesByExperience(experienceId: string): Promise<SpecialDate[]>;
  getSpecialDatesByDate(experienceId: string, dateStr: string): Promise<SpecialDate[]>;
  getAllSpecialDates(): Promise<SpecialDate[]>;
  getSpecialDate(id: string): Promise<SpecialDate | undefined>;
  createSpecialDate(specialDate: InsertSpecialDate): Promise<SpecialDate>;
  updateSpecialDate(id: string, specialDate: UpdateSpecialDate): Promise<SpecialDate | undefined>;
  deleteSpecialDate(id: string): Promise<void>;
  
  // Availability operations
  getAvailableReservationTimes(locationId: string, dateStr: string, partySize: number, experienceId?: string): Promise<{
    availableTimes: Array<{ time: string; available: boolean; mealPeriod: string; availableTableIds?: string[]; reason?: string }>;
    messages?: {
      closedMessage?: string | null;
      fullyBookedMessage?: string | null;
      privateEventMessage?: string | null;
    };
  }>;
  getMaximumAvailablePartySize(locationId: string, dateStr: string): Promise<{ maxPartySize: number; reason?: string }>;
  
  // Customer operations
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | undefined>;
  getCustomerByEmail(email: string): Promise<Customer | undefined>;
  searchCustomers(query: string): Promise<Customer[]>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, customer: UpdateCustomer): Promise<Customer | undefined>;
  deleteCustomer(id: string): Promise<void>;
  adjustCustomerPoints(id: string, adjustment: number): Promise<Customer | undefined>;
  
  // Customer visit operations
  getCustomerVisits(customerId: string): Promise<CustomerVisit[]>;
  getCustomerVisitsByExperience(customerId: string, experienceId: string): Promise<CustomerVisit[]>;
  createCustomerVisit(visit: InsertCustomerVisit): Promise<CustomerVisit>;
  updateCustomerVisit(id: string, updates: Partial<InsertCustomerVisit>): Promise<CustomerVisit | undefined>;
  
  // Footer link operations
  getFooterLinks(): Promise<FooterLink[]>;
  getFooterLink(id: string): Promise<FooterLink | undefined>;
  createFooterLink(link: InsertFooterLink): Promise<FooterLink>;
  updateFooterLink(id: string, link: Partial<InsertFooterLink>): Promise<FooterLink | undefined>;
  deleteFooterLink(id: string): Promise<void>;
  
  // Experience discount operations
  getDiscountsByExperience(experienceId: string): Promise<ExperienceDiscount[]>;
  getAllDiscounts(): Promise<ExperienceDiscount[]>;
  getDiscount(id: string): Promise<ExperienceDiscount | undefined>;
  getDiscountByCode(experienceId: string, code: string): Promise<ExperienceDiscount | undefined>;
  validateDiscountCode(experienceId: string, code: string): Promise<{ valid: boolean; discount?: ExperienceDiscount; message?: string }>;
  createDiscount(discount: InsertExperienceDiscount): Promise<ExperienceDiscount>;
  updateDiscount(id: string, discount: UpdateExperienceDiscount): Promise<ExperienceDiscount | undefined>;
  deleteDiscount(id: string): Promise<void>;
  incrementDiscountUsage(id: string): Promise<ExperienceDiscount | undefined>;
  
  // Club operations
  getClubs(): Promise<Club[]>;
  getClub(id: string): Promise<Club | undefined>;
  createClub(club: InsertClub): Promise<Club>;
  updateClub(id: string, club: UpdateClub): Promise<Club | undefined>;
  deleteClub(id: string): Promise<void>;
  
  // Club experience discount operations
  getClubExperienceDiscounts(clubId: string): Promise<ClubExperienceDiscount[]>;
  getClubExperienceDiscountByClubAndExperience(clubId: string, experienceId: string): Promise<ClubExperienceDiscount | undefined>;
  getAllClubExperienceDiscounts(): Promise<ClubExperienceDiscount[]>;
  createClubExperienceDiscount(discount: InsertClubExperienceDiscount): Promise<ClubExperienceDiscount>;
  updateClubExperienceDiscount(id: string, discount: UpdateClubExperienceDiscount): Promise<ClubExperienceDiscount | undefined>;
  deleteClubExperienceDiscount(id: string): Promise<void>;
  deleteClubExperienceDiscountsByClub(clubId: string): Promise<void>;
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

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(users.createdAt);
  }

  async updateUserRole(id: string, role: string, isActive?: boolean): Promise<User | undefined> {
    const updateData: Partial<UpsertUser & { isActive: boolean }> = { 
      role,
      updatedAt: new Date(),
    };
    if (isActive !== undefined) {
      updateData.isActive = isActive;
    }
    const [user] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, id))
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

  async toggleTablePause(id: string): Promise<LocationTable | undefined> {
    // Get current state
    const [currentTable] = await db
      .select()
      .from(locationTables)
      .where(eq(locationTables.id, id))
      .limit(1);
    
    if (!currentTable) return undefined;
    
    // Toggle isPaused
    const [updatedTable] = await db
      .update(locationTables)
      .set({ isPaused: !currentTable.isPaused, updatedAt: new Date() })
      .where(eq(locationTables.id, id))
      .returning();
    
    return updatedTable;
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

  async updateExperience(id: string, updates: UpdateExperience): Promise<Experience | undefined> {
    // Filter out undefined values to avoid setting columns to NULL
    const cleanedUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, value]) => value !== undefined)
    );
    
    const [experience] = await db
      .update(experiences)
      .set({ ...cleanedUpdates, updatedAt: new Date() })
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

  async getReservationsByLocationAndDate(locationId: string, dateStr: string): Promise<Reservation[]> {
    return await db
      .select()
      .from(reservations)
      .where(
        and(
          eq(reservations.locationId, locationId),
          sql`DATE(${reservations.reservationDate}) = ${dateStr}`,
          notInArray(reservations.status, ['cancelled'])
        )
      );
  }

  // Helper method to validate table availability
  private async assertTablesAvailable(
    tableIds: string[] | null | undefined,
    locationId: string
  ): Promise<void> {
    // Skip validation if no tables specified (ticketed experience)
    if (!tableIds || tableIds.length === 0) {
      return;
    }

    // Fetch all requested tables
    const tables = await db
      .select()
      .from(locationTables)
      .where(inArray(locationTables.id, tableIds));

    // Check if all requested tables were found
    if (tables.length !== tableIds.length) {
      const foundIds = tables.map(t => t.id);
      const missingIds = tableIds.filter(id => !foundIds.includes(id));
      throw new TableUnavailableError(
        "One or more tables not found",
        [],
        missingIds
      );
    }

    // Validate each table
    const invalidTables = tables.filter(
      t => !t.isActive || t.isPaused || t.locationId !== locationId
    );

    if (invalidTables.length > 0) {
      const labels = invalidTables.map(t => t.tableLabel);
      const ids = invalidTables.map(t => t.id);
      const reasons: string[] = [];
      
      invalidTables.forEach(t => {
        if (!t.isActive) reasons.push(`${t.tableLabel} is inactive`);
        else if (t.isPaused) reasons.push(`${t.tableLabel} is paused`);
        else if (t.locationId !== locationId) reasons.push(`${t.tableLabel} belongs to a different location`);
      });

      throw new TableUnavailableError(
        `One or more tables are unavailable: ${reasons.join(", ")}`,
        labels,
        ids
      );
    }
  }

  async createReservation(reservationData: InsertReservation): Promise<Reservation> {
    // Validate table availability before creating reservation
    await this.assertTablesAvailable(
      reservationData.locationTableIds,
      reservationData.locationId || ""
    );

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
    // If updating locationTableIds, validate table availability
    if (updates.locationTableIds !== undefined) {
      // Get the current reservation to check locationId if not provided in updates
      const current = await this.getReservation(id);
      const locationId = updates.locationId || current?.locationId || "";
      
      await this.assertTablesAvailable(
        updates.locationTableIds,
        locationId
      );
    }

    // Convert string date to Date object if present
    const processedUpdates: any = { ...updates };
    if (typeof processedUpdates.reservationDate === 'string') {
      processedUpdates.reservationDate = new Date(processedUpdates.reservationDate);
    }

    const [reservation] = await db
      .update(reservations)
      .set({ ...processedUpdates, updatedAt: new Date() })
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
  async getOperatingHoursByLocation(locationId: string): Promise<OperatingHours[]> {
    const locationPeriods = await this.getMealPeriodsByLocation(locationId);
    const periodIds = locationPeriods.map(p => p.id);
    if (periodIds.length === 0) return [];
    return await db.select().from(operatingHours).where(inArray(operatingHours.mealPeriodId, periodIds));
  }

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

  // Private events operations
  async getPrivateEventsByLocation(locationId: string): Promise<PrivateEvent[]> {
    return await db.select().from(privateEvents).where(eq(privateEvents.locationId, locationId));
  }

  async getPrivateEventsByDate(locationId: string, dateStr: string): Promise<PrivateEvent[]> {
    return await db.select().from(privateEvents).where(
      and(
        eq(privateEvents.locationId, locationId),
        eq(privateEvents.date, dateStr),
        eq(privateEvents.isActive, true)
      )
    );
  }

  async getAllPrivateEvents(): Promise<PrivateEvent[]> {
    return await db.select().from(privateEvents).orderBy(desc(privateEvents.date));
  }

  async getPrivateEvent(id: string): Promise<PrivateEvent | undefined> {
    const [event] = await db.select().from(privateEvents).where(eq(privateEvents.id, id));
    return event;
  }

  async createPrivateEvent(eventData: InsertPrivateEvent): Promise<PrivateEvent> {
    const [event] = await db.insert(privateEvents).values(eventData).returning();
    return event;
  }

  async updatePrivateEvent(id: string, eventData: Partial<InsertPrivateEvent>): Promise<PrivateEvent | undefined> {
    const [event] = await db
      .update(privateEvents)
      .set({ ...eventData, updatedAt: new Date() })
      .where(eq(privateEvents.id, id))
      .returning();
    return event;
  }

  async deletePrivateEvent(id: string): Promise<void> {
    await db.delete(privateEvents).where(eq(privateEvents.id, id));
  }

  // Special dates operations
  async getSpecialDatesByExperience(experienceId: string): Promise<SpecialDate[]> {
    return await db.select().from(specialDates).where(eq(specialDates.experienceId, experienceId));
  }

  async getSpecialDatesByDate(experienceId: string, dateStr: string): Promise<SpecialDate[]> {
    return await db.select().from(specialDates).where(
      and(
        eq(specialDates.experienceId, experienceId),
        eq(specialDates.isActive, true),
        sql`${specialDates.startDate} <= ${dateStr}`,
        sql`(${specialDates.endDate} IS NULL OR ${specialDates.endDate} >= ${dateStr})`
      )
    );
  }

  async getAllSpecialDates(): Promise<SpecialDate[]> {
    return await db.select().from(specialDates).orderBy(desc(specialDates.startDate));
  }

  async getSpecialDate(id: string): Promise<SpecialDate | undefined> {
    const [specialDate] = await db.select().from(specialDates).where(eq(specialDates.id, id));
    return specialDate;
  }

  async createSpecialDate(specialDateData: InsertSpecialDate): Promise<SpecialDate> {
    const [specialDate] = await db.insert(specialDates).values(specialDateData).returning();
    return specialDate;
  }

  async updateSpecialDate(id: string, specialDateData: UpdateSpecialDate): Promise<SpecialDate | undefined> {
    const filteredUpdates = Object.fromEntries(
      Object.entries(specialDateData).filter(([_, v]) => v !== undefined)
    );
    
    const [specialDate] = await db
      .update(specialDates)
      .set({ ...filteredUpdates, updatedAt: new Date() })
      .where(eq(specialDates.id, id))
      .returning();
    return specialDate;
  }

  async deleteSpecialDate(id: string): Promise<void> {
    await db.delete(specialDates).where(eq(specialDates.id, id));
  }

  // Availability operations
  async getAvailableReservationTimes(
    locationId: string,
    dateStr: string,
    partySize: number,
    experienceId?: string
  ): Promise<{
    availableTimes: Array<{ time: string; available: boolean; mealPeriod: string; availableTableIds?: string[]; reason?: string }>;
    messages?: {
      closedMessage?: string | null;
      fullyBookedMessage?: string | null;
      privateEventMessage?: string | null;
    };
  }> {
    const date = new Date(dateStr);
    const dayOfWeek = date.getDay();

    // Fetch experience custom messages if experienceId provided
    let customMessages: {
      closedMessage?: string | null;
      fullyBookedMessage?: string | null;
      privateEventMessage?: string | null;
    } | undefined;

    if (experienceId) {
      const experience = await this.getExperience(experienceId);
      if (experience) {
        customMessages = {
          closedMessage: experience.closedMessage,
          fullyBookedMessage: experience.fullyBookedMessage,
          privateEventMessage: experience.privateEventMessage,
        };
      }
      
      // Check for special dates that close this experience
      const specialDatesForDate = await this.getSpecialDatesByDate(experienceId, dateStr);
      if (specialDatesForDate.length > 0) {
        // Experience is closed on this date
        return { 
          availableTimes: [], 
          messages: customMessages ? { closedMessage: customMessages.closedMessage } : undefined 
        };
      }
    }

    // Get location to check reservation close time
    const location = await this.getLocation(locationId);
    if (!location) {
      return { 
        availableTimes: [], 
        messages: customMessages ? { closedMessage: customMessages.closedMessage } : undefined 
      };
    }

    // Get all tables for this location (exclude inactive and paused tables)
    const tables = await this.getLocationTablesByLocation(locationId);
    const activeTables = tables.filter(t => t.isActive && !t.isPaused);

    // Issue 3: Short-circuit if no tables configured
    if (activeTables.length === 0) {
      return { 
        availableTimes: [], 
        messages: customMessages ? { closedMessage: customMessages.closedMessage } : undefined 
      };
    }

    // Get turn time settings for this location
    const turnTimesList = await this.getTurnTimeSettingsByLocation(locationId);
    const activeTurnTimes = turnTimesList.filter(tt => tt.isActive);

    // Issue 3: Short-circuit if no turn time settings configured
    if (activeTurnTimes.length === 0) {
      return { 
        availableTimes: [], 
        messages: customMessages ? { closedMessage: customMessages.closedMessage } : undefined 
      };
    }

    // Get meal periods for this location
    const periods = await this.getMealPeriodsByLocation(locationId);
    const activePeriods = periods.filter(p => p.isActive);

    if (activePeriods.length === 0) {
      return { 
        availableTimes: [], 
        messages: customMessages ? { closedMessage: customMessages.closedMessage } : undefined 
      };
    }

    // Get private events for this date and location
    const privateEventsForDate = await this.getPrivateEventsByDate(locationId, dateStr);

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

    const availableSlots: Array<{ time: string; available: boolean; mealPeriod: string; availableTableIds?: string[]; reason?: string }> = [];
    let hasAnyPrivateEventBlocking = false;
    let hasAnyOpenPeriod = false;

    // Process each meal period
    for (const period of activePeriods) {
      // Check if this meal period has a private event blocking it
      const privateEventForPeriod = privateEventsForDate.find(pe => pe.mealPeriodId === period.id);
      if (privateEventForPeriod) {
        // Meal period is blocked by private event - track this
        hasAnyPrivateEventBlocking = true;
        continue;
      }

      // Check if this meal period is open on this day of week
      const operatingHoursForPeriod = allOperatingHours.filter(
        oh => oh.mealPeriodId === period.id && oh.dayOfWeek === dayOfWeek
      );

      // Treat absence of operating hours entry as "closed" (common admin pattern)
      const isOpenToday = operatingHoursForPeriod.length > 0 
        ? operatingHoursForPeriod.some(oh => oh.isOpen)
        : false; // Default to closed if no operating hours configured

      // Skip this period if it's not open on this day
      if (!isOpenToday) {
        continue;
      }

      // This period is open on this day
      hasAnyOpenPeriod = true;

      let slots: string[] = [];

      // Determine the effective end time (either meal period end or reservation close time)
      let effectiveEndTime = period.endTime;
      if (location.reservationCloseTime) {
        // Use the earlier of the two times
        if (this.compareTimeStrings(location.reservationCloseTime, period.endTime) < 0) {
          effectiveEndTime = location.reservationCloseTime;
        }
      }

      // Generate time slots for this open period
      slots.push(...this.generateTimeSlots(period.startTime, effectiveEndTime));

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
          reason: availabilityResult.reason,
        });
      }
    }

    // Determine which message to return based on the scenario
    let messageToReturn: typeof customMessages = undefined;
    
    if (customMessages) {
      const hasAnyAvailableSlot = availableSlots.some(slot => slot.available);
      
      // Priority order: Private Event > Closed > Fully Booked
      if (hasAnyPrivateEventBlocking) {
        // Any period blocked by private events - show message as notice
        messageToReturn = { privateEventMessage: customMessages.privateEventMessage };
      } else if (!hasAnyOpenPeriod) {
        // Location is closed (no operating hours indicate open for this day)
        messageToReturn = { closedMessage: customMessages.closedMessage };
      } else if (!hasAnyAvailableSlot) {
        // Location is open but fully booked (or zero slots due to configuration)
        messageToReturn = { fullyBookedMessage: customMessages.fullyBookedMessage };
      }
      // Otherwise: has available slots and no blocking events, return no message
    }

    return {
      availableTimes: availableSlots,
      messages: messageToReturn,
    };
  }

  async getMaximumAvailablePartySize(locationId: string, dateStr: string): Promise<{ maxPartySize: number; reason?: string }> {
    const date = new Date(dateStr);
    const dayOfWeek = date.getDay();

    // Get all active tables for this location (exclude inactive and paused), sorted by priority (desc) then capacity (desc)
    const tables = await this.getLocationTablesByLocation(locationId);
    const activeTables = tables.filter(t => t.isActive && !t.isPaused).sort((a, b) => {
      // Sort by priority descending, then by maxCapacity descending
      if (b.priority !== a.priority) {
        return b.priority - a.priority;
      }
      return b.maxCapacity - a.maxCapacity;
    });

    if (activeTables.length === 0) {
      return { maxPartySize: 0, reason: 'No tables configured for this location' };
    }

    // Get turn time settings, meal periods, operating hours, and flow controls
    const turnTimesList = await this.getTurnTimeSettingsByLocation(locationId);
    const activeTurnTimes = turnTimesList.filter(tt => tt.isActive);
    
    const periods = await this.getMealPeriodsByLocation(locationId);
    const activePeriods = periods.filter(p => p.isActive);

    if (activePeriods.length === 0) {
      return { maxPartySize: 0, reason: 'No meal periods configured for this location' };
    }

    // Get all operating hours for these meal periods
    const allOperatingHours = await db
      .select()
      .from(operatingHours)
      .where(inArray(operatingHours.mealPeriodId, activePeriods.map(p => p.id)));

    const flowControlsList = await this.getFlowControlsByLocation(locationId);
    const activeFlowControls = flowControlsList.filter(fc => fc.isActive);

    // Get existing reservations for this date (exclude cancelled)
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

    // Check daily covers limit first
    const controlsWithDailyLimit = activeFlowControls.filter(fc => fc.maxDailyCovers !== null);
    if (controlsWithDailyLimit.length > 0) {
      const minDailyLimit = Math.min(...controlsWithDailyLimit.map(fc => fc.maxDailyCovers!));
      const totalDailyCovers = existingReservations.reduce(
        (total, res) => total + (res.partySize || 0),
        0
      );
      const remainingDailyCapacity = minDailyLimit - totalDailyCovers;

      if (remainingDailyCapacity <= 0) {
        return { 
          maxPartySize: 0, 
          reason: `Daily reservation limit reached (${totalDailyCovers}/${minDailyLimit} covers)` 
        };
      }
    }

    // Check each meal period and find the maximum party size that could be accommodated
    // by checking actual table availability across all time slots
    let maxAvailablePartySize = 0;

    for (const period of activePeriods) {
      // Check if this meal period is open on this day of week
      const operatingHoursForPeriod = allOperatingHours.filter(
        oh => oh.mealPeriodId === period.id && oh.dayOfWeek === dayOfWeek && oh.isOpen
      );

      // Generate time slots - use meal period hours as default when no operating hours specified
      const slots = this.generateTimeSlots(period.startTime, period.endTime);

      // For each time slot, check what's the maximum party size we can accommodate
      for (const timeSlot of slots) {
        const maxForThisSlot = this.getMaxPartySizeForTimeSlot(
          timeSlot,
          dateStr,
          period,
          activeFlowControls,
          activeTurnTimes,
          activeTables,
          existingReservations
        );

        maxAvailablePartySize = Math.max(maxAvailablePartySize, maxForThisSlot);
      }
    }

    // Apply daily limit cap if applicable (single check at the end)
    const controlsWithDailyLimit2 = activeFlowControls.filter(fc => fc.maxDailyCovers !== null);
    if (controlsWithDailyLimit2.length > 0) {
      const minDailyLimit = Math.min(...controlsWithDailyLimit2.map(fc => fc.maxDailyCovers!));
      const totalDailyCovers = existingReservations.reduce(
        (total, res) => total + (res.partySize || 0),
        0
      );
      const remainingDailyCapacity = minDailyLimit - totalDailyCovers;
      
      if (remainingDailyCapacity < maxAvailablePartySize) {
        return { 
          maxPartySize: remainingDailyCapacity,
          reason: `Limited by remaining daily capacity (${remainingDailyCapacity} of ${minDailyLimit} daily covers available)`
        };
      }
    }

    if (maxAvailablePartySize === 0) {
      return { maxPartySize: 0, reason: 'All tables are booked for this date' };
    }

    return { maxPartySize: maxAvailablePartySize };
  }

  private getMaxPartySizeForTimeSlot(
    timeSlot: string,
    dateStr: string,
    mealPeriod: MealPeriod,
    flowControls: FlowControl[],
    turnTimes: TurnTimeSettings[],
    tables: LocationTable[],
    existingReservations: Reservation[]
  ): number {
    // Try party sizes from largest to smallest table capacity
    const maxCapacity = Math.max(...tables.map(t => t.maxCapacity));
    
    for (let partySize = maxCapacity; partySize >= 1; partySize--) {
      const result = this.isTimeSlotAvailable(
        timeSlot,
        dateStr,
        partySize,
        mealPeriod,
        flowControls,
        turnTimes,
        tables,
        existingReservations
      );

      if (result.available) {
        return partySize;
      }
    }

    return 0; // No availability for any party size at this time slot
  }

  private calculateMaxPartySizeFromCombinations(tables: LocationTable[]): number {
    // Find the maximum capacity possible by combining tables
    let maxCombinedCapacity = 0;

    for (const table of tables) {
      if (table.combinableWith && table.combinableWith.length > 0) {
        // Calculate total capacity of this table + all its combinable partners
        const combinableTables = tables.filter(t => table.combinableWith.includes(t.id));
        const totalCapacity = table.maxCapacity + combinableTables.reduce((sum, t) => sum + t.maxCapacity, 0);
        maxCombinedCapacity = Math.max(maxCombinedCapacity, totalCapacity);
      }
    }

    return maxCombinedCapacity;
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

  private compareTimeStrings(time1: string, time2: string): number {
    // Returns -1 if time1 < time2, 0 if equal, 1 if time1 > time2
    const minutes1 = this.timeToMinutes(time1);
    const minutes2 = this.timeToMinutes(time2);
    return minutes1 - minutes2;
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
  ): { available: boolean; availableTableIds: string[]; reason?: string } {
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
        return { 
          available: false, 
          availableTableIds: [], 
          reason: `Interval limit reached (${coversInInterval + partySize}/${minIntervalLimit} covers for ${minIntervalMinutes}-minute period)`
        };
      }

      // Check daily covers if set
      if (minDailyLimit !== null) {
        const totalDailyCovers = existingReservations.reduce(
          (total, res) => total + (res.partySize || 0),
          0
        );

        if (totalDailyCovers + partySize > minDailyLimit) {
          return { 
            available: false, 
            availableTableIds: [], 
            reason: `Daily reservation limit reached (${totalDailyCovers + partySize}/${minDailyLimit} covers)`
          };
        }
      }
    }

    // Issue 1: Check table availability and collect available table IDs
    const turnTime = this.getTurnTimeForPartySize(partySize, mealPeriod.id, turnTimes);
    
    // Find suitable tables (single or combination)
    const suitableTables = this.findSuitableTables(partySize, tables);
    
    if (suitableTables.length === 0) {
      const maxTableCapacity = Math.max(...tables.map(t => t.maxCapacity));
      return { 
        available: false, 
        availableTableIds: [], 
        reason: `No tables can accommodate ${partySize} guests (largest table seats ${maxTableCapacity})`
      };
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
      return { 
        available: false, 
        availableTableIds: [], 
        reason: `All tables for ${partySize} guests are booked at this time`
      };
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

  // Customer operations
  async getCustomers(): Promise<Customer[]> {
    return await db.select().from(customers).orderBy(desc(customers.createdAt));
  }

  async getCustomer(id: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer;
  }

  async getCustomerByEmail(email: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.email, email.toLowerCase()));
    return customer;
  }

  async searchCustomers(query: string): Promise<Customer[]> {
    const searchTerm = `%${query.toLowerCase()}%`;
    return await db.select().from(customers).where(
      sql`LOWER(${customers.firstName}) LIKE ${searchTerm} OR 
          LOWER(${customers.lastName}) LIKE ${searchTerm} OR 
          LOWER(${customers.email}) LIKE ${searchTerm} OR 
          ${customers.phone} LIKE ${searchTerm}`
    ).orderBy(desc(customers.createdAt));
  }

  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const [newCustomer] = await db.insert(customers).values({
      ...customer,
      email: customer.email.toLowerCase(),
    }).returning();
    return newCustomer;
  }

  async updateCustomer(id: string, updates: UpdateCustomer): Promise<Customer | undefined> {
    const updateData = updates.email ? { ...updates, email: updates.email.toLowerCase() } : updates;
    const [updated] = await db.update(customers)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(customers.id, id))
      .returning();
    return updated;
  }

  async deleteCustomer(id: string): Promise<void> {
    await db.delete(customers).where(eq(customers.id, id));
  }

  async adjustCustomerPoints(id: string, adjustment: number): Promise<Customer | undefined> {
    const customer = await this.getCustomer(id);
    if (!customer) return undefined;
    
    const newPoints = Math.max(0, customer.loyaltyPoints + adjustment);
    const [updated] = await db.update(customers)
      .set({ loyaltyPoints: newPoints, updatedAt: new Date() })
      .where(eq(customers.id, id))
      .returning();
    return updated;
  }

  // Customer visit operations
  async getCustomerVisits(customerId: string): Promise<CustomerVisit[]> {
    return await db.select().from(customerVisits)
      .where(eq(customerVisits.customerId, customerId))
      .orderBy(desc(customerVisits.visitDate));
  }

  async getCustomerVisitsByExperience(customerId: string, experienceId: string): Promise<CustomerVisit[]> {
    return await db.select().from(customerVisits)
      .where(and(
        eq(customerVisits.customerId, customerId),
        eq(customerVisits.experienceId, experienceId)
      ))
      .orderBy(desc(customerVisits.visitDate));
  }

  async createCustomerVisit(visit: InsertCustomerVisit): Promise<CustomerVisit> {
    const [newVisit] = await db.insert(customerVisits).values(visit).returning();
    return newVisit;
  }

  async updateCustomerVisit(id: string, updates: Partial<InsertCustomerVisit>): Promise<CustomerVisit | undefined> {
    const [updated] = await db.update(customerVisits)
      .set(updates)
      .where(eq(customerVisits.id, id))
      .returning();
    return updated;
  }

  // Footer link operations
  async getFooterLinks(): Promise<FooterLink[]> {
    return await db.select().from(footerLinks)
      .where(eq(footerLinks.isActive, true))
      .orderBy(footerLinks.displayOrder, footerLinks.name);
  }

  async getFooterLink(id: string): Promise<FooterLink | undefined> {
    const [link] = await db.select().from(footerLinks).where(eq(footerLinks.id, id));
    return link;
  }

  async createFooterLink(link: InsertFooterLink): Promise<FooterLink> {
    const [newLink] = await db.insert(footerLinks).values(link).returning();
    return newLink;
  }

  async updateFooterLink(id: string, link: Partial<InsertFooterLink>): Promise<FooterLink | undefined> {
    const [updated] = await db.update(footerLinks)
      .set({ ...link, updatedAt: new Date() })
      .where(eq(footerLinks.id, id))
      .returning();
    return updated;
  }

  async deleteFooterLink(id: string): Promise<void> {
    await db.delete(footerLinks).where(eq(footerLinks.id, id));
  }

  // Experience discount operations
  async getDiscountsByExperience(experienceId: string): Promise<ExperienceDiscount[]> {
    return await db.select().from(experienceDiscounts)
      .where(eq(experienceDiscounts.experienceId, experienceId))
      .orderBy(experienceDiscounts.code);
  }

  async getAllDiscounts(): Promise<ExperienceDiscount[]> {
    return await db.select().from(experienceDiscounts)
      .orderBy(experienceDiscounts.experienceId, experienceDiscounts.code);
  }

  async getDiscount(id: string): Promise<ExperienceDiscount | undefined> {
    const [discount] = await db.select().from(experienceDiscounts)
      .where(eq(experienceDiscounts.id, id));
    return discount;
  }

  async getDiscountByCode(experienceId: string, code: string): Promise<ExperienceDiscount | undefined> {
    const [discount] = await db.select().from(experienceDiscounts)
      .where(and(
        eq(experienceDiscounts.experienceId, experienceId),
        eq(experienceDiscounts.code, code.toUpperCase())
      ));
    return discount;
  }

  async validateDiscountCode(experienceId: string, code: string): Promise<{ valid: boolean; discount?: ExperienceDiscount; message?: string }> {
    const discount = await this.getDiscountByCode(experienceId, code);
    
    if (!discount) {
      return { valid: false, message: "Invalid discount code" };
    }
    
    if (!discount.isActive) {
      return { valid: false, message: "This discount code is no longer active" };
    }
    
    // Check max uses
    if (discount.maxUses !== null && discount.usedCount >= discount.maxUses) {
      return { valid: false, message: "This discount code has reached its maximum uses" };
    }
    
    // Check date validity
    const today = new Date().toISOString().split('T')[0];
    if (discount.validFrom && today < discount.validFrom) {
      return { valid: false, message: "This discount code is not yet valid" };
    }
    if (discount.validUntil && today > discount.validUntil) {
      return { valid: false, message: "This discount code has expired" };
    }
    
    return { valid: true, discount };
  }

  async createDiscount(discount: InsertExperienceDiscount): Promise<ExperienceDiscount> {
    const [newDiscount] = await db.insert(experienceDiscounts).values(discount).returning();
    return newDiscount;
  }

  async updateDiscount(id: string, discount: UpdateExperienceDiscount): Promise<ExperienceDiscount | undefined> {
    const [updated] = await db.update(experienceDiscounts)
      .set({ ...discount, updatedAt: new Date() })
      .where(eq(experienceDiscounts.id, id))
      .returning();
    return updated;
  }

  async deleteDiscount(id: string): Promise<void> {
    await db.delete(experienceDiscounts).where(eq(experienceDiscounts.id, id));
  }

  async incrementDiscountUsage(id: string): Promise<ExperienceDiscount | undefined> {
    const [updated] = await db.update(experienceDiscounts)
      .set({ 
        usedCount: sql`${experienceDiscounts.usedCount} + 1`,
        updatedAt: new Date() 
      })
      .where(eq(experienceDiscounts.id, id))
      .returning();
    return updated;
  }

  // Club operations
  async getClubs(): Promise<Club[]> {
    return await db.select().from(clubs)
      .orderBy(clubs.displayOrder, clubs.name);
  }

  async getClub(id: string): Promise<Club | undefined> {
    const [club] = await db.select().from(clubs)
      .where(eq(clubs.id, id));
    return club;
  }

  async createClub(club: InsertClub): Promise<Club> {
    const [newClub] = await db.insert(clubs).values(club).returning();
    return newClub;
  }

  async updateClub(id: string, club: UpdateClub): Promise<Club | undefined> {
    const [updated] = await db.update(clubs)
      .set({ ...club, updatedAt: new Date() })
      .where(eq(clubs.id, id))
      .returning();
    return updated;
  }

  async deleteClub(id: string): Promise<void> {
    await db.delete(clubs).where(eq(clubs.id, id));
  }

  // Club experience discount operations
  async getClubExperienceDiscounts(clubId: string): Promise<ClubExperienceDiscount[]> {
    return await db.select().from(clubExperienceDiscounts)
      .where(eq(clubExperienceDiscounts.clubId, clubId));
  }

  async getClubExperienceDiscountByClubAndExperience(clubId: string, experienceId: string): Promise<ClubExperienceDiscount | undefined> {
    const [discount] = await db.select().from(clubExperienceDiscounts)
      .where(and(
        eq(clubExperienceDiscounts.clubId, clubId),
        eq(clubExperienceDiscounts.experienceId, experienceId)
      ));
    return discount;
  }

  async getAllClubExperienceDiscounts(): Promise<ClubExperienceDiscount[]> {
    return await db.select().from(clubExperienceDiscounts);
  }

  async createClubExperienceDiscount(discount: InsertClubExperienceDiscount): Promise<ClubExperienceDiscount> {
    const [newDiscount] = await db.insert(clubExperienceDiscounts).values(discount).returning();
    return newDiscount;
  }

  async updateClubExperienceDiscount(id: string, discount: UpdateClubExperienceDiscount): Promise<ClubExperienceDiscount | undefined> {
    const [updated] = await db.update(clubExperienceDiscounts)
      .set({ ...discount, updatedAt: new Date() })
      .where(eq(clubExperienceDiscounts.id, id))
      .returning();
    return updated;
  }

  async deleteClubExperienceDiscount(id: string): Promise<void> {
    await db.delete(clubExperienceDiscounts).where(eq(clubExperienceDiscounts.id, id));
  }

  async deleteClubExperienceDiscountsByClub(clubId: string): Promise<void> {
    await db.delete(clubExperienceDiscounts).where(eq(clubExperienceDiscounts.clubId, clubId));
  }
}

export const storage = new DatabaseStorage();
