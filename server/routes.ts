import type { Express } from "express";
import { createServer, type Server } from "http";
import Stripe from "stripe";
import { storage, TableUnavailableError } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { sendEmail, generateReservationConfirmationEmail, generateReservationCancellationEmail } from "./email";
import { 
  insertExperienceSchema,
  updateExperienceSchema,
  insertReservationSchema, 
  insertLocationSchema, 
  insertLocationTableSchema, 
  updateLocationTableSchema, 
  insertSiteSettingsSchema,
  insertFooterLinkSchema,
  insertMealPeriodSchema,
  insertOperatingHoursSchema,
  insertFlowControlSchema,
  insertTurnTimeSettingsSchema,
  updateTurnTimeSettingsSchema,
  insertPrivateEventSchema,
  insertSpecialDateSchema,
  updateSpecialDateSchema,
  insertCustomerSchema,
  updateCustomerSchema,
  insertCustomerVisitSchema,
  updateUserRoleSchema,
  insertExperienceDiscountSchema,
  updateExperienceDiscountSchema,
  insertClubSchema,
  updateClubSchema,
  insertClubExperienceDiscountSchema,
  updateClubExperienceDiscountSchema,
  userRoles,
  timeSlots,
  reservations,
  locationTables
} from "@shared/schema";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { db } from "./db";
import { eq, and, sql, not, inArray } from "drizzle-orm";

let stripe: Stripe | null = null;

if (process.env.STRIPE_SECRET_KEY) {
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
} else {
  console.warn('WARNING: STRIPE_SECRET_KEY not set. Payment functionality will be disabled.');
}

function normalizeTime(time: string | null | undefined): string | undefined {
  if (!time) return undefined;
  
  // Handle 24-hour format (HH:MM or H:MM)
  const hhmmMatch = time.match(/^([0-1]?[0-9]|2[0-3]):([0-5][0-9])$/);
  if (hhmmMatch) {
    const hours = parseInt(hhmmMatch[1]).toString().padStart(2, '0');
    return `${hours}:${hhmmMatch[2]}`;
  }
  
  // Handle 12-hour format with AM/PM (e.g., "11:00 AM" or "2:30 PM")
  // Only accept hours 1-12 for valid 12-hour format
  const ampmMatch = time.match(/^([1-9]|1[0-2]):([0-5][0-9])\s*(AM|PM)$/i);
  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1]);
    const minutes = ampmMatch[2];
    const period = ampmMatch[3].toUpperCase();
    
    // Convert to 24-hour format
    if (period === 'PM' && hours !== 12) {
      hours += 12;
    } else if (period === 'AM' && hours === 12) {
      hours = 0;
    }
    
    return `${hours.toString().padStart(2, '0')}:${minutes}`;
  }
  
  throw new Error(`Invalid time format: ${time}. Expected HH:MM or HH:MM AM/PM format.`);
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Object storage routes
  app.get("/objects/:objectPath(*)", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", isAuthenticated, async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error generating upload URL:", error);
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  });

  app.put("/api/experiences/:id/images", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const { primaryImageURL, secondaryImageURL } = req.body;
      const objectStorageService = new ObjectStorageService();

      const updateData: { primaryImageKey?: string | null; secondaryImageKey?: string | null } = {};

      if (primaryImageURL !== undefined) {
        if (primaryImageURL === "" || primaryImageURL === null) {
          updateData.primaryImageKey = null;
        } else {
          updateData.primaryImageKey = await objectStorageService.trySetObjectEntityAclPolicy(
            primaryImageURL,
            {
              owner: userId,
              visibility: "public",
            }
          );
        }
      }

      if (secondaryImageURL !== undefined) {
        if (secondaryImageURL === "" || secondaryImageURL === null) {
          updateData.secondaryImageKey = null;
        } else {
          updateData.secondaryImageKey = await objectStorageService.trySetObjectEntityAclPolicy(
            secondaryImageURL,
            {
              owner: userId,
              visibility: "public",
            }
          );
        }
      }

      const updated = await storage.updateExperience(req.params.id, updateData);

      if (!updated) {
        return res.status(404).json({ error: "Experience not found" });
      }

      res.json(updated);
    } catch (error) {
      console.error("Error updating experience images:", error);
      res.status(500).json({ error: "Failed to update images" });
    }
  });

  // Location routes (read public, write admin only)
  app.get("/api/locations", async (req, res) => {
    try {
      const locations = await storage.getLocations();
      res.json(locations);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch locations: " + error.message });
    }
  });

  app.get("/api/locations/:id", async (req, res) => {
    try {
      const location = await storage.getLocation(req.params.id);
      if (!location) {
        return res.status(404).json({ message: "Location not found" });
      }
      res.json(location);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch location: " + error.message });
    }
  });

  app.post("/api/locations", isAuthenticated, async (req, res) => {
    try {
      const validated = insertLocationSchema.parse(req.body);
      const location = await storage.createLocation(validated);
      res.json(location);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create location: " + error.message });
    }
  });

  app.patch("/api/locations/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = insertLocationSchema.partial().parse(req.body);
      const location = await storage.updateLocation(req.params.id, validated);
      if (!location) {
        return res.status(404).json({ message: "Location not found" });
      }
      res.json(location);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update location: " + error.message });
    }
  });

  app.delete("/api/locations/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteLocation(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete location: " + error.message });
    }
  });

  // Get available reservation times for a location (public endpoint)
  app.get("/api/locations/:locationId/available-times", async (req, res) => {
    try {
      const { locationId } = req.params;
      const { date, partySize, experienceId } = req.query;

      if (!date || !partySize) {
        return res.status(400).json({ message: "Missing required parameters: date and partySize" });
      }

      const partySizeNum = parseInt(partySize as string, 10);
      if (isNaN(partySizeNum) || partySizeNum < 1) {
        return res.status(400).json({ message: "partySize must be a positive number" });
      }

      // Validate date format (YYYY-MM-DD)
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(date as string)) {
        return res.status(400).json({ message: "Date must be in YYYY-MM-DD format" });
      }

      // Normalize experienceId to string | undefined (Express query params can be string | array | null)
      const experienceIdStr = typeof experienceId === 'string' ? experienceId : undefined;

      const result = await storage.getAvailableReservationTimes(
        locationId,
        date as string,
        partySizeNum,
        experienceIdStr
      );

      res.json(result);
    } catch (error: any) {
      console.error("Error fetching available times:", error);
      res.status(500).json({ message: "Failed to fetch available times: " + error.message });
    }
  });

  // Get maximum available party size for a location and date (public endpoint)
  app.get("/api/locations/:locationId/max-party-size", async (req, res) => {
    try {
      const { locationId } = req.params;
      const { date } = req.query;

      if (!date) {
        return res.status(400).json({ message: "Missing required parameter: date" });
      }

      // Validate date format (YYYY-MM-DD)
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(date as string)) {
        return res.status(400).json({ message: "Date must be in YYYY-MM-DD format" });
      }

      const result = await storage.getMaximumAvailablePartySize(
        locationId,
        date as string
      );

      res.json(result);
    } catch (error: any) {
      console.error("Error fetching max party size:", error);
      res.status(500).json({ message: "Failed to fetch maximum party size: " + error.message });
    }
  });

  // Location table routes (read public, write admin only)
  app.get("/api/locations/:locationId/tables", async (req, res) => {
    try {
      const tables = await storage.getLocationTablesByLocation(req.params.locationId);
      res.json(tables);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch tables: " + error.message });
    }
  });

  app.get("/api/location-tables", async (req, res) => {
    try {
      const tables = await storage.getAllLocationTables();
      res.json(tables);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch all tables: " + error.message });
    }
  });

  app.post("/api/location-tables", isAuthenticated, async (req, res) => {
    try {
      const validated = insertLocationTableSchema.parse(req.body);
      
      // Validate combinableWith IDs if provided
      if (validated.combinableWith && validated.combinableWith.length > 0) {
        const locationTables = await storage.getLocationTablesByLocation(validated.locationId);
        const validIds = new Set(locationTables.map(t => t.id));
        validated.combinableWith = validated.combinableWith.filter(id => validIds.has(id));
      }
      
      const table = await storage.createLocationTable(validated);
      res.json(table);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create table: " + error.message });
    }
  });

  app.patch("/api/location-tables/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = updateLocationTableSchema.parse(req.body);
      
      // Validate combinableWith IDs if provided
      if (validated.combinableWith) {
        // Fetch the current table to get its locationId
        const allTables = await storage.getAllLocationTables();
        const currentTable = allTables.find(t => t.id === req.params.id);
        
        if (currentTable) {
          const locationId = validated.locationId || currentTable.locationId;
          const locationTables = await storage.getLocationTablesByLocation(locationId);
          const validIds = new Set(locationTables.map(t => t.id).filter(id => id !== req.params.id));
          validated.combinableWith = validated.combinableWith.filter(id => validIds.has(id));
        }
      }
      
      const table = await storage.updateLocationTable(req.params.id, validated);
      if (!table) {
        return res.status(404).json({ message: "Table not found" });
      }
      res.json(table);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update table: " + error.message });
    }
  });

  app.delete("/api/location-tables/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteLocationTable(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete table: " + error.message });
    }
  });

  app.patch("/api/location-tables/:id/toggle-pause", isAuthenticated, async (req, res) => {
    try {
      const table = await storage.toggleTablePause(req.params.id);
      if (!table) {
        return res.status(404).json({ message: "Table not found" });
      }
      res.json(table);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to toggle table pause: " + error.message });
    }
  });

  // Meal period routes (read public, write admin only)
  app.get("/api/locations/:locationId/meal-periods", async (req, res) => {
    try {
      const mealPeriods = await storage.getMealPeriodsByLocation(req.params.locationId);
      res.json(mealPeriods);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch meal periods: " + error.message });
    }
  });

  app.get("/api/meal-periods", async (req, res) => {
    try {
      const mealPeriods = await storage.getAllMealPeriods();
      res.json(mealPeriods);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch all meal periods: " + error.message });
    }
  });

  app.post("/api/meal-periods", isAuthenticated, async (req, res) => {
    try {
      const validated = insertMealPeriodSchema.parse(req.body);
      const mealPeriod = await storage.createMealPeriod(validated);
      res.json(mealPeriod);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create meal period: " + error.message });
    }
  });

  app.patch("/api/meal-periods/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = insertMealPeriodSchema.partial().parse(req.body);
      const mealPeriod = await storage.updateMealPeriod(req.params.id, validated);
      if (!mealPeriod) {
        return res.status(404).json({ message: "Meal period not found" });
      }
      res.json(mealPeriod);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update meal period: " + error.message });
    }
  });

  app.delete("/api/meal-periods/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteMealPeriod(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete meal period: " + error.message });
    }
  });

  // Operating hours routes (read public, write admin only)
  app.get("/api/locations/:locationId/operating-hours", async (req, res) => {
    try {
      const hours = await storage.getOperatingHoursByLocation(req.params.locationId);
      res.json(hours);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch operating hours by location: " + error.message });
    }
  });

  app.get("/api/meal-periods/:mealPeriodId/operating-hours", async (req, res) => {
    try {
      const hours = await storage.getOperatingHoursByMealPeriod(req.params.mealPeriodId);
      res.json(hours);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch operating hours: " + error.message });
    }
  });

  app.get("/api/operating-hours", async (req, res) => {
    try {
      const hours = await storage.getAllOperatingHours();
      res.json(hours);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch all operating hours: " + error.message });
    }
  });

  app.post("/api/operating-hours", isAuthenticated, async (req, res) => {
    try {
      const validated = insertOperatingHoursSchema.parse(req.body);
      const hours = await storage.createOperatingHours(validated);
      res.json(hours);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create operating hours: " + error.message });
    }
  });

  app.post("/api/operating-hours/bulk", isAuthenticated, async (req, res) => {
    try {
      const validated = req.body.map((item: any) => insertOperatingHoursSchema.parse(item));
      const hours = await storage.createMultipleOperatingHours(validated);
      res.json(hours);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create operating hours: " + error.message });
    }
  });

  app.patch("/api/operating-hours/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = insertOperatingHoursSchema.partial().parse(req.body);
      const hours = await storage.updateOperatingHours(req.params.id, validated);
      if (!hours) {
        return res.status(404).json({ message: "Operating hours not found" });
      }
      res.json(hours);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update operating hours: " + error.message });
    }
  });

  app.delete("/api/operating-hours/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteOperatingHours(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete operating hours: " + error.message });
    }
  });

  // Flow control routes (read public, write admin only)
  app.get("/api/locations/:locationId/flow-controls", async (req, res) => {
    try {
      const flowControls = await storage.getFlowControlsByLocation(req.params.locationId);
      res.json(flowControls);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch flow controls: " + error.message });
    }
  });

  app.get("/api/flow-controls", async (req, res) => {
    try {
      const flowControls = await storage.getAllFlowControls();
      res.json(flowControls);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch all flow controls: " + error.message });
    }
  });

  app.post("/api/flow-controls", isAuthenticated, async (req, res) => {
    try {
      const validated = insertFlowControlSchema.parse(req.body);
      const flowControl = await storage.createFlowControl(validated);
      res.json(flowControl);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create flow control: " + error.message });
    }
  });

  app.patch("/api/flow-controls/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = insertFlowControlSchema.partial().parse(req.body);
      const flowControl = await storage.updateFlowControl(req.params.id, validated);
      if (!flowControl) {
        return res.status(404).json({ message: "Flow control not found" });
      }
      res.json(flowControl);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update flow control: " + error.message });
    }
  });

  app.delete("/api/flow-controls/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteFlowControl(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete flow control: " + error.message });
    }
  });

  // Turn time settings routes (read public, write admin only)
  app.get("/api/locations/:locationId/turn-times", async (req, res) => {
    try {
      const turnTimes = await storage.getTurnTimeSettingsByLocation(req.params.locationId);
      res.json(turnTimes);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch turn times: " + error.message });
    }
  });

  app.get("/api/turn-times", async (req, res) => {
    try {
      const turnTimes = await storage.getAllTurnTimeSettings();
      res.json(turnTimes);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch all turn times: " + error.message });
    }
  });

  app.post("/api/turn-times", isAuthenticated, async (req, res) => {
    try {
      const validated = insertTurnTimeSettingsSchema.parse(req.body);
      const turnTime = await storage.createTurnTimeSettings(validated);
      res.json(turnTime);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create turn time: " + error.message });
    }
  });

  app.patch("/api/turn-times/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = updateTurnTimeSettingsSchema.parse(req.body);
      const turnTime = await storage.updateTurnTimeSettings(req.params.id, validated);
      if (!turnTime) {
        return res.status(404).json({ message: "Turn time not found" });
      }
      res.json(turnTime);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update turn time: " + error.message });
    }
  });

  app.delete("/api/turn-times/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteTurnTimeSettings(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete turn time: " + error.message });
    }
  });

  // Private events routes (read public, write admin only)
  app.get("/api/private-events", async (req, res) => {
    try {
      const events = await storage.getAllPrivateEvents();
      res.json(events);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch all private events: " + error.message });
    }
  });

  app.get("/api/private-events/location/:locationId", async (req, res) => {
    try {
      const events = await storage.getPrivateEventsByLocation(req.params.locationId);
      res.json(events);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch private events: " + error.message });
    }
  });

  app.get("/api/private-events/check-conflicts", isAuthenticated, async (req, res) => {
    try {
      const { locationId, mealPeriodId, date, startTime, endTime, excludeEventId } = req.query;
      
      if (!locationId || !date || !startTime || !endTime) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      // Normalize times (cast to string since we validated they exist)
      const normalizedStartTime = normalizeTime(startTime as string)!;
      const normalizedEndTime = normalizeTime(endTime as string)!;
      
      // Get all reservations for this location on this date
      const allReservations = await storage.getReservationsByLocationAndDate(locationId as string, date as string);
      
      // Filter reservations that overlap with the private event time range
      const conflictingReservations = allReservations.filter((reservation: typeof allReservations[0]) => {
        // Skip if no reservation time
        if (!reservation.reservationTime) return false;
        
        // If mealPeriodId is specified, we could additionally filter by meal period
        // but for now, check all reservations in the time range
        
        const resTime = reservation.reservationTime;
        
        // Check if reservation time falls within the private event time range
        // or if the reservation's duration overlaps with the private event
        return resTime >= normalizedStartTime && resTime < normalizedEndTime;
      });
      
      res.json({
        hasConflicts: conflictingReservations.length > 0,
        conflictCount: conflictingReservations.length,
        conflicts: conflictingReservations.map((r: typeof conflictingReservations[0]) => ({
          id: r.id,
          customerName: r.customerName,
          customerEmail: r.customerEmail,
          time: r.reservationTime,
          partySize: r.partySize || r.ticketQuantity,
          experienceName: r.experienceId, // Will need to join with experiences if we want name
        })),
      });
    } catch (error: any) {
      console.error("Error checking conflicts:", error);
      res.status(500).json({ message: "Failed to check conflicts: " + error.message });
    }
  });

  app.get("/api/private-events/:id", async (req, res) => {
    try {
      const event = await storage.getPrivateEvent(req.params.id);
      if (!event) {
        return res.status(404).json({ message: "Private event not found" });
      }
      res.json(event);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch private event: " + error.message });
    }
  });

  app.post("/api/private-events", isAuthenticated, async (req, res) => {
    try {
      const validated = insertPrivateEventSchema.parse(req.body);
      
      // Normalize time values to HH:MM format
      const normalizedData = {
        ...validated,
        startTime: normalizeTime(validated.startTime)!,
        endTime: normalizeTime(validated.endTime)!,
      };
      
      const event = await storage.createPrivateEvent(normalizedData);
      res.json(event);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create private event: " + error.message });
    }
  });

  app.patch("/api/private-events/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = insertPrivateEventSchema.partial().parse(req.body);
      
      // Normalize time values to HH:MM format if present
      const normalizedData = {
        ...validated,
        ...(validated.startTime && { startTime: normalizeTime(validated.startTime)! }),
        ...(validated.endTime && { endTime: normalizeTime(validated.endTime)! }),
      };
      
      const event = await storage.updatePrivateEvent(req.params.id, normalizedData);
      if (!event) {
        return res.status(404).json({ message: "Private event not found" });
      }
      res.json(event);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update private event: " + error.message });
    }
  });

  app.delete("/api/private-events/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deletePrivateEvent(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete private event: " + error.message });
    }
  });

  // Special dates routes (read public, write admin only)
  app.get("/api/special-dates", async (req, res) => {
    try {
      const specialDates = await storage.getAllSpecialDates();
      res.json(specialDates);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch all special dates: " + error.message });
    }
  });

  app.get("/api/special-dates/experience/:experienceId", async (req, res) => {
    try {
      const specialDates = await storage.getSpecialDatesByExperience(req.params.experienceId);
      res.json(specialDates);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch special dates: " + error.message });
    }
  });

  app.get("/api/special-dates/:id", async (req, res) => {
    try {
      const specialDate = await storage.getSpecialDate(req.params.id);
      if (!specialDate) {
        return res.status(404).json({ message: "Special date not found" });
      }
      res.json(specialDate);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch special date: " + error.message });
    }
  });

  app.post("/api/special-dates", isAuthenticated, async (req, res) => {
    try {
      const validated = insertSpecialDateSchema.parse(req.body);
      const specialDate = await storage.createSpecialDate(validated);
      res.json(specialDate);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create special date: " + error.message });
    }
  });

  app.patch("/api/special-dates/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = updateSpecialDateSchema.parse(req.body);
      const specialDate = await storage.updateSpecialDate(req.params.id, validated);
      if (!specialDate) {
        return res.status(404).json({ message: "Special date not found" });
      }
      res.json(specialDate);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update special date: " + error.message });
    }
  });

  app.delete("/api/special-dates/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteSpecialDate(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete special date: " + error.message });
    }
  });

  // Site settings routes (read public, write admin only)
  app.get("/api/settings", async (req, res) => {
    try {
      const settings = await storage.getSiteSettings();
      res.json(settings);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch settings: " + error.message });
    }
  });

  app.put("/api/settings", isAuthenticated, async (req, res) => {
    try {
      const validated = insertSiteSettingsSchema.parse(req.body);
      const settings = await storage.updateSiteSettings(validated);
      res.json(settings);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update settings: " + error.message });
    }
  });

  app.put("/api/settings/image", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const { headerImageURL } = req.body;
      const objectStorageService = new ObjectStorageService();

      let normalizedImageUrl: string | null = null;

      if (headerImageURL === "" || headerImageURL === null) {
        normalizedImageUrl = null;
      } else if (headerImageURL) {
        normalizedImageUrl = await objectStorageService.trySetObjectEntityAclPolicy(
          headerImageURL,
          {
            owner: userId,
            visibility: "public",
          }
        );
      }

      const settings = await storage.updateSiteSettings({ headerImageUrl: normalizedImageUrl || null });
      res.json(settings);
    } catch (error: any) {
      console.error("Error updating header image:", error);
      res.status(500).json({ message: "Failed to update header image: " + error.message });
    }
  });

  // Public experience routes
  app.get("/api/experiences", async (req, res) => {
    try {
      const experiences = await storage.getExperiences();
      res.json(experiences);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch experiences: " + error.message });
    }
  });

  app.get("/api/experiences/:id", async (req, res) => {
    try {
      const experience = await storage.getExperience(req.params.id);
      if (!experience) {
        return res.status(404).json({ message: "Experience not found" });
      }
      res.json(experience);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch experience: " + error.message });
    }
  });

  app.get("/api/experiences/:id/timeslots", async (req, res) => {
    try {
      const timeSlots = await storage.getTimeSlotsByExperience(req.params.id);
      res.json(timeSlots);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch time slots: " + error.message });
    }
  });

  // Get time slot availability for a specific date
  app.get("/api/timeslots/:id/availability", async (req, res) => {
    try {
      const { date } = req.query;
      if (!date) {
        return res.status(400).json({ message: "Date parameter is required" });
      }
      // Use date string directly to avoid timezone issues
      const availability = await storage.getTimeSlotAvailability(req.params.id, date as string);
      res.json(availability);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch availability: " + error.message });
    }
  });

  // Protected experience management routes (admin only)
  app.post("/api/experiences", isAuthenticated, async (req, res) => {
    try {
      const validated = insertExperienceSchema.parse(req.body);
      const experience = await storage.createExperience(validated);
      res.status(201).json(experience);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create experience: " + error.message });
    }
  });

  app.put("/api/experiences/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = updateExperienceSchema.parse(req.body);
      const experience = await storage.updateExperience(req.params.id, validated);
      if (!experience) {
        return res.status(404).json({ message: "Experience not found" });
      }
      res.json(experience);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update experience: " + error.message });
    }
  });

  app.delete("/api/experiences/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteExperience(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete experience: " + error.message });
    }
  });

  // Time slot management
  app.post("/api/experiences/:id/timeslots", isAuthenticated, async (req, res) => {
    try {
      const { days, times, capacity } = req.body;
      
      if (!Array.isArray(days) || !Array.isArray(times) || !capacity) {
        return res.status(400).json({ message: "Invalid time slot data" });
      }

      const timeSlots = [];
      for (const day of days) {
        for (const time of times) {
          timeSlots.push({
            experienceId: req.params.id,
            dayOfWeek: day,
            time,
            capacity,
          });
        }
      }

      const created = await storage.createMultipleTimeSlots(timeSlots);
      res.status(201).json(created);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create time slots: " + error.message });
    }
  });

  // Public reservation routes
  app.post("/api/reservations", async (req, res) => {
    try {
      const validated = insertReservationSchema.parse(req.body);
      
      // Normalize time format before any validation
      validated.reservationTime = normalizeTime(validated.reservationTime);
      
      // Validate reservation date is always required
      if (!validated.reservationDate) {
        return res.status(400).json({ message: "Reservation date is required" });
      }
      
      // Fetch experience to determine reservation type
      const experience = await storage.getExperience(validated.experienceId);
      if (!experience) {
        return res.status(404).json({ message: "Experience not found" });
      }
      
      // Validate required fields based on reservation type
      const hasTickets = validated.ticketQuantity != null && validated.ticketQuantity > 0;
      const hasPartySize = validated.partySize != null && validated.partySize > 0;
      const isTicketed = experience.reservationType === 'ticketed';
      
      let reservation;
      
      if (isTicketed) {
        // Ticketed event - Perform entire check-and-insert in ONE transaction
        if (!hasTickets) {
          return res.status(400).json({ message: "Ticket quantity is required for ticketed events" });
        }
        if (!validated.reservationTime) {
          return res.status(400).json({ message: "Reservation time is required for ticketed events" });
        }
        if (!validated.timeSlotId) {
          return res.status(400).json({ message: "Time slot is required for ticketed events" });
        }

        // Perform entire check-and-insert in ONE transaction to prevent race conditions
        reservation = await db.transaction(async (tx) => {
          // Lock the time slot row
          const timeSlot = await tx.select()
            .from(timeSlots)
            .where(eq(timeSlots.id, validated.timeSlotId!))
            .for('update')
            .limit(1);
          
          if (!timeSlot || timeSlot.length === 0) {
            throw new Error("Time slot not found");
          }
          
          // Count booked tickets with lock held
          const result = await tx.select({ 
            totalTickets: sql<number>`COALESCE(SUM(${reservations.ticketQuantity}), 0)` 
          })
          .from(reservations)
          .where(
            and(
              eq(reservations.timeSlotId, validated.timeSlotId!),
              sql`DATE(${reservations.reservationDate}) = ${validated.reservationDate}`,
              not(eq(reservations.status, 'cancelled'))
            )
          );
          
          const booked = Number(result[0]?.totalTickets || 0);
          const available = timeSlot[0].capacity - booked;
          
          if (available < validated.ticketQuantity!) {
            throw new Error(`Only ${available} tickets available for this time slot. Requested: ${validated.ticketQuantity}`);
          }
          
          // INSERT within the SAME transaction (lock still held)
          const [newReservation] = await tx.insert(reservations)
            .values({
              ...validated,
              reservationDate: new Date(validated.reservationDate),
              status: 'pending',
            })
            .returning();
          
          return newReservation;
        });
      } else {
        // Table reservation - Perform entire check-and-insert in ONE transaction
        if (!hasPartySize) {
          return res.status(400).json({ message: "Party size is required for table reservations" });
        }
        
        if (!validated.reservationTime) {
          return res.status(400).json({ message: "Reservation time is required for table reservations" });
        }
        
        if (!validated.locationId) {
          return res.status(400).json({ message: "Location is required for table reservations" });
        }
        
        // Perform entire check-and-insert in ONE transaction to prevent race conditions
        reservation = await db.transaction(async (tx) => {
          // Lock all active and non-paused tables for the location
          const availableTables = await tx.select()
            .from(locationTables)
            .where(and(
              eq(locationTables.locationId, validated.locationId!),
              eq(locationTables.isActive, true),
              eq(locationTables.isPaused, false)
            ))
            .for('update');
          
          if (availableTables.length === 0) {
            throw new Error("No tables configured for this location");
          }
          
          // Get existing reservations with lock context
          const existingReservations = await tx.select()
            .from(reservations)
            .where(and(
              eq(reservations.locationId, validated.locationId!),
              sql`DATE(${reservations.reservationDate}) = ${validated.reservationDate}`,
              not(eq(reservations.status, 'cancelled'))
            ));
          
          // Find a suitable table for the party size
          // Check tables in order of capacity (smallest that fits)
          const suitableTables = availableTables
            .filter(t => t.minCapacity <= validated.partySize! && t.maxCapacity >= validated.partySize!)
            .sort((a, b) => a.maxCapacity - b.maxCapacity);
          
          // Check each suitable table to see if it's available at the requested time
          let suitableTable = null;
          for (const table of suitableTables) {
            const isTableBooked = existingReservations.some(r => 
              r.tableId === table.id && r.reservationTime === validated.reservationTime
            );
            
            if (!isTableBooked) {
              suitableTable = table;
              break;
            }
          }
          
          if (!suitableTable) {
            throw new Error("SLOT_NO_LONGER_AVAILABLE");
          }
          
          // INSERT within the SAME transaction (lock still held)
          const [newReservation] = await tx.insert(reservations)
            .values({
              ...validated,
              reservationDate: new Date(validated.reservationDate),
              status: 'confirmed',
              tableId: suitableTable.id,
            })
            .returning();
          
          return newReservation;
        });
      }
      
      // Automatically create or link customer and record visit (async, don't block response)
      (async () => {
        try {
          // Find or create customer by email
          let customer = await storage.getCustomerByEmail(reservation.customerEmail);
          
          if (!customer) {
            // Parse name into first and last
            const nameParts = reservation.customerName.trim().split(/\s+/);
            const firstName = nameParts[0] || reservation.customerName;
            const lastName = nameParts.slice(1).join(' ') || '';
            
            customer = await storage.createCustomer({
              firstName,
              lastName,
              email: reservation.customerEmail,
              phone: reservation.customerPhone || null,
              clubStatus: 'none',
              loyaltyPoints: 0,
            });
          }
          
          // Link reservation to customer
          if (customer && !reservation.customerId) {
            await storage.updateReservation(reservation.id, { customerId: customer.id });
          }
          
          // Create visit record
          if (customer) {
            await storage.createCustomerVisit({
              customerId: customer.id,
              reservationId: reservation.id,
              experienceId: reservation.experienceId,
              visitDate: reservation.reservationDate instanceof Date 
                ? reservation.reservationDate.toISOString().split('T')[0]
                : String(reservation.reservationDate).split('T')[0],
              visitTime: reservation.reservationTime || null,
              partySize: reservation.partySize || reservation.ticketQuantity || null,
              status: reservation.status === 'confirmed' ? 'completed' : 'confirmed',
            });
          }
        } catch (customerError) {
          console.error("Failed to create/link customer:", customerError);
          // Don't fail the reservation if customer linking fails
        }
      })();
      
      // Send confirmation email asynchronously (don't block the response)
      (async () => {
        try {
          // Validate required email data
          if (!reservation.customerEmail || !reservation.customerName) {
            console.log("Skipping confirmation email - missing customer email or name");
            return;
          }
          
          // Fetch experience and location data with proper error handling
          const experience = reservation.experienceId 
            ? await storage.getExperience(reservation.experienceId)
            : undefined;
          const location = reservation.locationId 
            ? await storage.getLocation(reservation.locationId)
            : undefined;
          
          const emailData = generateReservationConfirmationEmail({
            reservation,
            experience,
            location,
            guestName: reservation.customerName,
            guestEmail: reservation.customerEmail,
          });
          
          await sendEmail(
            reservation.customerEmail,
            emailData.subject,
            emailData.html,
            emailData.text
          );
          
          console.log(`Confirmation email sent to ${reservation.customerEmail} for reservation ${reservation.id}`);
        } catch (emailError) {
          console.error("Failed to send confirmation email:", emailError);
          // Don't fail the reservation if email fails
        }
      })();
      
      // Return the reservation (transaction is now committed with lock held throughout)
      res.status(201).json(reservation);
    } catch (error: any) {
      // Handle table unavailability errors
      if (error instanceof TableUnavailableError) {
        return res.status(400).json({ 
          message: error.message,
          invalidTableLabels: error.invalidTableLabels,
          invalidTableIds: error.invalidTableIds,
          code: "TABLES_UNAVAILABLE"
        });
      }
      
      // Handle specific error messages from transaction
      if (error.message === "SLOT_NO_LONGER_AVAILABLE") {
        return res.status(409).json({ 
          message: "This time slot is no longer available. Please select a different time.",
          code: "SLOT_NO_LONGER_AVAILABLE"
        });
      }
      
      // Check for unique constraint violations (PostgreSQL error code 23505)
      if (error.code === '23505') {
        // Table reservation constraint violation
        if (error.constraint_name === 'idx_table_reservation_unique') {
          return res.status(409).json({ 
            message: "This table and time slot combination is no longer available. Please select a different time or refresh availability.",
            code: "TABLE_ALREADY_BOOKED"
          });
        }
        
        // Ticketed event constraint violation
        if (error.constraint_name === 'idx_ticketed_reservation_unique') {
          return res.status(409).json({ 
            message: "You have already booked this time slot for this date. Please select a different time.",
            code: "DUPLICATE_BOOKING"
          });
        }
      }
      
      res.status(400).json({ message: "Failed to create reservation: " + error.message });
    }
  });

  app.get("/api/reservations/:id", async (req, res) => {
    try {
      const reservation = await storage.getReservation(req.params.id);
      if (!reservation) {
        return res.status(404).json({ message: "Reservation not found" });
      }
      res.json(reservation);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch reservation: " + error.message });
    }
  });

  // Protected reservation management routes (admin only)
  app.get("/api/reservations", isAuthenticated, async (req, res) => {
    try {
      const reservations = await storage.getReservations();
      res.json(reservations);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch reservations: " + error.message });
    }
  });

  app.put("/api/reservations/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = insertReservationSchema.partial().parse(req.body);
      const reservation = await storage.updateReservation(req.params.id, validated);
      if (!reservation) {
        return res.status(404).json({ message: "Reservation not found" });
      }
      res.json(reservation);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update reservation: " + error.message });
    }
  });

  // Stripe payment route for one-time payments
  app.post("/api/create-payment-intent", async (req, res) => {
    if (!stripe) {
      return res.status(503).json({ message: "Payment processing is not configured. Please contact support." });
    }
    
    try {
      const { amount, reservationId } = req.body;
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: "usd",
        metadata: {
          reservationId: reservationId || "",
        },
      });

      // Update reservation with payment intent ID but keep status as pending until payment confirmed
      if (reservationId) {
        await storage.updateReservation(reservationId, {
          paymentIntentId: paymentIntent.id,
        });
      }

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      res.status(500).json({ message: "Error creating payment intent: " + error.message });
    }
  });

  // Public endpoint to confirm payment after Stripe redirect
  app.post("/api/confirm-payment/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { paymentIntentClientSecret } = req.body;

      // Stripe must be configured and client secret must be provided
      if (!stripe) {
        return res.status(503).json({ message: "Payment processing is not configured" });
      }

      if (!paymentIntentClientSecret) {
        return res.status(400).json({ message: "Payment intent client secret is required" });
      }

      // Get reservation
      const reservation = await storage.getReservation(id);
      if (!reservation) {
        return res.status(404).json({ message: "Reservation not found" });
      }

      // Reservation must be pending and have a payment intent ID
      if (reservation.status !== 'pending') {
        return res.status(400).json({ message: "Reservation is not pending payment" });
      }

      if (!reservation.paymentIntentId) {
        return res.status(400).json({ message: "Reservation has no payment intent" });
      }

      // Verify the payment intent with Stripe
      try {
        // Extract payment intent ID from client secret
        const paymentIntentId = paymentIntentClientSecret.split('_secret_')[0];
        
        // Payment intent must match the one stored in the reservation
        if (paymentIntentId !== reservation.paymentIntentId) {
          return res.status(400).json({ message: "Payment intent does not match reservation" });
        }

        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
        
        if (paymentIntent.status !== 'succeeded') {
          return res.status(400).json({ message: "Payment not completed" });
        }
      } catch (error) {
        return res.status(400).json({ message: "Invalid payment intent" });
      }

      // Update reservation to confirmed
      const updated = await storage.updateReservation(id, { status: 'confirmed' });
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ message: "Error confirming payment: " + error.message });
    }
  });

  // ==================== CUSTOMER ROUTES ====================

  // Get all customers (admin only)
  app.get("/api/customers", isAuthenticated, async (req, res) => {
    try {
      const customers = await storage.getCustomers();
      res.json(customers);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch customers: " + error.message });
    }
  });

  // Search customers (admin only)
  app.get("/api/customers/search", isAuthenticated, async (req, res) => {
    try {
      const { q } = req.query;
      if (!q || typeof q !== 'string') {
        return res.status(400).json({ message: "Search query is required" });
      }
      const customers = await storage.searchCustomers(q);
      res.json(customers);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to search customers: " + error.message });
    }
  });

  // Get customer by ID (admin only)
  app.get("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      const customer = await storage.getCustomer(req.params.id);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch customer: " + error.message });
    }
  });

  // Create customer (admin only)
  app.post("/api/customers", isAuthenticated, async (req, res) => {
    try {
      const validated = insertCustomerSchema.parse(req.body);
      
      // Check if customer with email already exists
      const existing = await storage.getCustomerByEmail(validated.email);
      if (existing) {
        return res.status(400).json({ message: "A customer with this email already exists" });
      }
      
      const customer = await storage.createCustomer(validated);
      res.status(201).json(customer);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create customer: " + error.message });
    }
  });

  // Update customer (admin only)
  app.put("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = updateCustomerSchema.parse(req.body);
      
      // If updating email, check for duplicates
      if (validated.email) {
        const existing = await storage.getCustomerByEmail(validated.email);
        if (existing && existing.id !== req.params.id) {
          return res.status(400).json({ message: "A customer with this email already exists" });
        }
      }
      
      const customer = await storage.updateCustomer(req.params.id, validated);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update customer: " + error.message });
    }
  });

  // Delete customer (admin only)
  app.delete("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteCustomer(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete customer: " + error.message });
    }
  });

  // Adjust customer loyalty points (admin only)
  app.post("/api/customers/:id/adjust-points", isAuthenticated, async (req, res) => {
    try {
      const { adjustment } = req.body;
      if (typeof adjustment !== 'number') {
        return res.status(400).json({ message: "Adjustment must be a number" });
      }
      
      const customer = await storage.adjustCustomerPoints(req.params.id, adjustment);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to adjust points: " + error.message });
    }
  });

  // Get customer visits (admin only)
  app.get("/api/customers/:id/visits", isAuthenticated, async (req, res) => {
    try {
      const visits = await storage.getCustomerVisits(req.params.id);
      res.json(visits);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch customer visits: " + error.message });
    }
  });

  // Get customer visits by experience (admin only)
  app.get("/api/customers/:id/visits/:experienceId", isAuthenticated, async (req, res) => {
    try {
      const visits = await storage.getCustomerVisitsByExperience(req.params.id, req.params.experienceId);
      res.json(visits);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch customer visits: " + error.message });
    }
  });

  // Create customer visit manually (admin only)
  app.post("/api/customers/:id/visits", isAuthenticated, async (req, res) => {
    try {
      const validated = insertCustomerVisitSchema.parse({
        ...req.body,
        customerId: req.params.id,
      });
      const visit = await storage.createCustomerVisit(validated);
      res.status(201).json(visit);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create visit: " + error.message });
    }
  });

  // ==================== USER MANAGEMENT ROUTES ====================

  // Get all users (admin only)
  app.get("/api/users", isAuthenticated, async (req, res) => {
    try {
      // Check if current user is admin
      const currentUser = req.user as { id: string; role?: string } | undefined;
      if (!currentUser) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const user = await storage.getUser(currentUser.id);
      if (!user || (user.role !== 'admin' && user.role !== 'manager')) {
        return res.status(403).json({ message: "Access denied. Admin or Manager role required." });
      }
      
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch users: " + error.message });
    }
  });

  // Get current user info
  app.get("/api/users/me", isAuthenticated, async (req, res) => {
    try {
      const currentUser = req.user as { id: string } | undefined;
      if (!currentUser) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const user = await storage.getUser(currentUser.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch user: " + error.message });
    }
  });

  // Update user role (admin only)
  app.put("/api/users/:id/role", isAuthenticated, async (req, res) => {
    try {
      // Check if current user is admin
      const currentUser = req.user as { id: string; role?: string } | undefined;
      if (!currentUser) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const adminUser = await storage.getUser(currentUser.id);
      if (!adminUser || adminUser.role !== 'admin') {
        return res.status(403).json({ message: "Access denied. Admin role required." });
      }
      
      // Prevent admin from demoting themselves
      if (req.params.id === currentUser.id && req.body.role !== 'admin') {
        return res.status(400).json({ message: "Cannot change your own admin role" });
      }
      
      const validated = updateUserRoleSchema.parse(req.body);
      const user = await storage.updateUserRole(req.params.id, validated.role, validated.isActive);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update user role: " + error.message });
    }
  });

  // Get available roles
  app.get("/api/users/roles", isAuthenticated, async (req, res) => {
    res.json(userRoles);
  });

  // ==================== FOOTER LINKS ROUTES ====================

  // Get all footer links (public)
  app.get("/api/footer-links", async (req, res) => {
    try {
      const links = await storage.getFooterLinks();
      res.json(links);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch footer links: " + error.message });
    }
  });

  // Get footer link by ID (admin only)
  app.get("/api/footer-links/:id", isAuthenticated, async (req, res) => {
    try {
      const link = await storage.getFooterLink(req.params.id);
      if (!link) {
        return res.status(404).json({ message: "Footer link not found" });
      }
      res.json(link);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch footer link: " + error.message });
    }
  });

  // Create footer link (admin only)
  app.post("/api/footer-links", isAuthenticated, async (req, res) => {
    try {
      const validated = insertFooterLinkSchema.parse(req.body);
      const link = await storage.createFooterLink(validated);
      res.status(201).json(link);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create footer link: " + error.message });
    }
  });

  // Update footer link (admin only)
  app.put("/api/footer-links/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = insertFooterLinkSchema.partial().parse(req.body);
      const link = await storage.updateFooterLink(req.params.id, validated);
      if (!link) {
        return res.status(404).json({ message: "Footer link not found" });
      }
      res.json(link);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update footer link: " + error.message });
    }
  });

  // Delete footer link (admin only)
  app.delete("/api/footer-links/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteFooterLink(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete footer link: " + error.message });
    }
  });

  // ============ EXPERIENCE DISCOUNTS ============

  // Get all discounts (admin only)
  app.get("/api/discounts", isAuthenticated, async (req, res) => {
    try {
      const discounts = await storage.getAllDiscounts();
      res.json(discounts);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch discounts: " + error.message });
    }
  });

  // Get discounts by experience (admin only)
  app.get("/api/experiences/:experienceId/discounts", isAuthenticated, async (req, res) => {
    try {
      const discounts = await storage.getDiscountsByExperience(req.params.experienceId);
      res.json(discounts);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch discounts: " + error.message });
    }
  });

  // Get single discount (admin only)
  app.get("/api/discounts/:id", isAuthenticated, async (req, res) => {
    try {
      const discount = await storage.getDiscount(req.params.id);
      if (!discount) {
        return res.status(404).json({ message: "Discount not found" });
      }
      res.json(discount);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch discount: " + error.message });
    }
  });

  // Validate discount code (public - for checkout)
  app.post("/api/experiences/:experienceId/validate-discount", async (req, res) => {
    try {
      const { code } = req.body;
      if (!code) {
        return res.status(400).json({ valid: false, message: "Discount code is required" });
      }
      const result = await storage.validateDiscountCode(req.params.experienceId, code);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ valid: false, message: "Failed to validate discount code: " + error.message });
    }
  });

  // Create discount (admin only)
  app.post("/api/experiences/:experienceId/discounts", isAuthenticated, async (req, res) => {
    try {
      const validated = insertExperienceDiscountSchema.parse({
        ...req.body,
        experienceId: req.params.experienceId,
      });
      const discount = await storage.createDiscount(validated);
      res.status(201).json(discount);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create discount: " + error.message });
    }
  });

  // Update discount (admin only)
  app.put("/api/discounts/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = updateExperienceDiscountSchema.parse(req.body);
      const discount = await storage.updateDiscount(req.params.id, validated);
      if (!discount) {
        return res.status(404).json({ message: "Discount not found" });
      }
      res.json(discount);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update discount: " + error.message });
    }
  });

  // Delete discount (admin only)
  app.delete("/api/discounts/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteDiscount(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete discount: " + error.message });
    }
  });

  // ============== CLUB ROUTES ==============

  // Get all clubs (admin only)
  app.get("/api/clubs", isAuthenticated, async (req, res) => {
    try {
      const clubs = await storage.getClubs();
      res.json(clubs);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch clubs: " + error.message });
    }
  });

  // Get single club (admin only)
  app.get("/api/clubs/:id", isAuthenticated, async (req, res) => {
    try {
      const club = await storage.getClub(req.params.id);
      if (!club) {
        return res.status(404).json({ message: "Club not found" });
      }
      res.json(club);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch club: " + error.message });
    }
  });

  // Create club (admin only)
  app.post("/api/clubs", isAuthenticated, async (req, res) => {
    try {
      const validated = insertClubSchema.parse(req.body);
      const club = await storage.createClub(validated);
      res.status(201).json(club);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create club: " + error.message });
    }
  });

  // Update club (admin only)
  app.put("/api/clubs/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = updateClubSchema.parse(req.body);
      const club = await storage.updateClub(req.params.id, validated);
      if (!club) {
        return res.status(404).json({ message: "Club not found" });
      }
      res.json(club);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update club: " + error.message });
    }
  });

  // Delete club (admin only)
  app.delete("/api/clubs/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteClub(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete club: " + error.message });
    }
  });

  // Get club experience discounts for a club (admin only)
  app.get("/api/clubs/:clubId/discounts", isAuthenticated, async (req, res) => {
    try {
      const discounts = await storage.getClubExperienceDiscounts(req.params.clubId);
      res.json(discounts);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch club discounts: " + error.message });
    }
  });

  // Get all club experience discounts (admin only)
  app.get("/api/club-discounts", isAuthenticated, async (req, res) => {
    try {
      const discounts = await storage.getAllClubExperienceDiscounts();
      res.json(discounts);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch club discounts: " + error.message });
    }
  });

  // Create club experience discount (admin only)
  app.post("/api/clubs/:clubId/discounts", isAuthenticated, async (req, res) => {
    try {
      const validated = insertClubExperienceDiscountSchema.parse({
        ...req.body,
        clubId: req.params.clubId,
      });
      
      // Check if discount already exists for this club/experience combo
      const existing = await storage.getClubExperienceDiscountByClubAndExperience(
        req.params.clubId,
        validated.experienceId
      );
      if (existing) {
        return res.status(400).json({ message: "A discount for this experience already exists for this club" });
      }
      
      const discount = await storage.createClubExperienceDiscount(validated);
      res.status(201).json(discount);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to create club discount: " + error.message });
    }
  });

  // Update club experience discount (admin only)
  app.put("/api/club-discounts/:id", isAuthenticated, async (req, res) => {
    try {
      const validated = updateClubExperienceDiscountSchema.parse(req.body);
      const discount = await storage.updateClubExperienceDiscount(req.params.id, validated);
      if (!discount) {
        return res.status(404).json({ message: "Club discount not found" });
      }
      res.json(discount);
    } catch (error: any) {
      res.status(400).json({ message: "Failed to update club discount: " + error.message });
    }
  });

  // Delete club experience discount (admin only)
  app.delete("/api/club-discounts/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteClubExperienceDiscount(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete club discount: " + error.message });
    }
  });

  // Get club discount for a specific experience (public - for booking)
  app.get("/api/clubs/:clubId/experiences/:experienceId/discount", async (req, res) => {
    try {
      const discount = await storage.getClubExperienceDiscountByClubAndExperience(
        req.params.clubId,
        req.params.experienceId
      );
      if (!discount) {
        return res.json({ hasDiscount: false });
      }
      if (!discount.isActive) {
        return res.json({ hasDiscount: false });
      }
      res.json({
        hasDiscount: true,
        discountType: discount.discountType,
        discountValue: discount.discountValue,
      });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch club discount: " + error.message });
    }
  });

  // Check for club member discount by email (public - for booking)
  app.post("/api/experiences/:experienceId/check-club-discount", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.json({ hasDiscount: false });
      }
      
      // Look up customer by email
      const customer = await storage.getCustomerByEmail(email);
      if (!customer || !customer.clubId) {
        return res.json({ hasDiscount: false });
      }
      
      // Check if club is active
      const club = await storage.getClub(customer.clubId);
      if (!club || !club.isActive) {
        return res.json({ hasDiscount: false });
      }
      
      // Check for club discount for this experience
      const discount = await storage.getClubExperienceDiscountByClubAndExperience(
        customer.clubId,
        req.params.experienceId
      );
      if (!discount || !discount.isActive) {
        return res.json({ hasDiscount: false });
      }
      
      res.json({
        hasDiscount: true,
        clubName: club.name,
        discountType: discount.discountType,
        discountValue: discount.discountValue,
      });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to check club discount: " + error.message });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
