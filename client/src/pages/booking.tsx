import { useState, useEffect } from "react";
import { useParams, useLocation, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Calendar as CalendarIcon, Clock, Users, Loader2 } from "lucide-react";
import type { Experience, TimeSlot } from "@shared/schema";
import { format, addDays, startOfToday } from "date-fns";

const bookingFormSchema = z.object({
  customerName: z.string().min(2, "Name must be at least 2 characters"),
  customerEmail: z.string().email("Please enter a valid email address"),
  customerPhone: z.string().optional(),
  partySize: z.number().min(1).optional(),
  ticketQuantity: z.number().min(1).optional(),
  specialRequests: z.string().optional(),
});

type BookingFormValues = z.infer<typeof bookingFormSchema>;

export default function Booking() {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedTime, setSelectedTime] = useState<string>();
  const [availableTimeSlots, setAvailableTimeSlots] = useState<string[]>([]);

  const { data: experience, isLoading: experienceLoading } = useQuery<Experience>({
    queryKey: ["/api/experiences", id],
  });

  const { data: timeSlots } = useQuery<TimeSlot[]>({
    queryKey: ["/api/experiences", id, "timeslots"],
    enabled: !!experience && experience.reservationType === 'ticketed',
  });

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: {
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      specialRequests: "",
      partySize: 2,
      ticketQuantity: 1,
    },
  });

  // Update available time slots when date changes
  useEffect(() => {
    if (selectedDate && timeSlots) {
      const dayOfWeek = selectedDate.getDay();
      const availableSlots = timeSlots
        .filter(slot => slot.dayOfWeek === dayOfWeek)
        .map(slot => slot.time)
        .sort();
      setAvailableTimeSlots(availableSlots);
      if (availableSlots.length > 0 && !availableSlots.includes(selectedTime || "")) {
        setSelectedTime(undefined);
      }
    }
  }, [selectedDate, timeSlots, selectedTime]);

  const createReservationMutation = useMutation({
    mutationFn: async (data: BookingFormValues) => {
      if (!experience || !selectedDate) {
        throw new Error("Missing required data");
      }

      const reservationData = {
        experienceId: experience.id,
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone || null,
        reservationDate: format(selectedDate, "yyyy-MM-dd"),
        reservationTime: selectedTime || null,
        partySize: experience.reservationType === 'table' ? data.partySize : null,
        ticketQuantity: experience.reservationType === 'ticketed' ? data.ticketQuantity : null,
        totalAmount: experience.reservationType === 'ticketed' && experience.price
          ? (parseFloat(experience.price) * (data.ticketQuantity || 1)).toString()
          : null,
        status: 'pending',
        specialRequests: data.specialRequests || null,
      };

      const response = await apiRequest("POST", "/api/reservations", reservationData);
      return response.json();
    },
    onSuccess: (reservation) => {
      if (experience?.reservationType === 'ticketed' && reservation.totalAmount) {
        // Redirect to checkout
        navigate(`/checkout/${reservation.id}`);
      } else {
        // Direct confirmation for table reservations
        toast({
          title: "Reservation Confirmed!",
          description: "You will receive a confirmation email shortly.",
        });
        navigate(`/confirmation/${reservation.id}`);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Reservation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: BookingFormValues) => {
    if (!selectedDate) {
      toast({
        title: "Please select a date",
        description: "A reservation date is required",
        variant: "destructive",
      });
      return;
    }

    if (experience?.reservationType === 'ticketed' && !selectedTime) {
      toast({
        title: "Please select a time",
        description: "A time slot is required for ticketed events",
        variant: "destructive",
      });
      return;
    }

    createReservationMutation.mutate(data);
  };

  if (experienceLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!experience) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <p className="text-lg text-muted-foreground mb-4">Experience not found</p>
            <Button asChild data-testid="button-back-home">
              <Link href="/">Return Home</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isTicketed = experience.reservationType === 'ticketed';

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b sticky top-0 bg-background z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center">
          <Button variant="ghost" asChild data-testid="button-back">
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Link>
          </Button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Experience Info */}
        <div className="mb-8">
          <h1 className="font-serif text-3xl md:text-4xl font-semibold mb-2">
            {experience.name}
          </h1>
          {experience.description && (
            <p className="text-lg text-muted-foreground">{experience.description}</p>
          )}
          {isTicketed && experience.price && (
            <p className="text-xl font-semibold text-foreground mt-4">
              ${parseFloat(experience.price).toFixed(2)} per person
            </p>
          )}
        </div>

        {/* Booking Form */}
        <div className="grid md:grid-cols-2 gap-8">
          {/* Date & Time Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarIcon className="w-5 h-5" />
                Select {isTicketed ? 'Date & Time' : 'Date'}
              </CardTitle>
              <CardDescription>
                {isTicketed
                  ? 'Choose your preferred date and available time slot'
                  : 'Choose your reservation date'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                disabled={(date) => date < startOfToday()}
                className="rounded-md border"
                data-testid="calendar-date"
              />

              {isTicketed && selectedDate && (
                <div className="space-y-2">
                  <FormLabel>Time Slot</FormLabel>
                  {availableTimeSlots.length > 0 ? (
                    <Select value={selectedTime} onValueChange={setSelectedTime}>
                      <SelectTrigger data-testid="select-time">
                        <SelectValue placeholder="Select a time" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableTimeSlots.map((time) => (
                          <SelectItem key={time} value={time}>
                            {time}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No time slots available for this date
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Guest Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Guest Information
              </CardTitle>
              <CardDescription>Please provide your contact details</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="customerName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="John Doe" {...field} data-testid="input-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="customerEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email *</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="john@example.com"
                            {...field}
                            data-testid="input-email"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="customerPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input
                            type="tel"
                            placeholder="(555) 123-4567"
                            {...field}
                            data-testid="input-phone"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {isTicketed ? (
                    <FormField
                      control={form.control}
                      name="ticketQuantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Number of Tickets *</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                              data-testid="input-tickets"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ) : (
                    <FormField
                      control={form.control}
                      name="partySize"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Party Size *</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                              data-testid="input-party-size"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  <FormField
                    control={form.control}
                    name="specialRequests"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Special Requests</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Any dietary restrictions or special accommodations..."
                            {...field}
                            data-testid="input-requests"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={createReservationMutation.isPending}
                    data-testid="button-submit"
                  >
                    {createReservationMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : isTicketed ? (
                      'Continue to Payment'
                    ) : (
                      'Confirm Reservation'
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
