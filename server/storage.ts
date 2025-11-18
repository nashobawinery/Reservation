import {
  users,
  experiences,
  timeSlots,
  reservations,
  type User,
  type UpsertUser,
  type Experience,
  type InsertExperience,
  type TimeSlot,
  type InsertTimeSlot,
  type Reservation,
  type InsertReservation,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, count, inArray } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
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
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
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
}

export const storage = new DatabaseStorage();
