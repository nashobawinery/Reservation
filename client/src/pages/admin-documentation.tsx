import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, Calendar, Clock, Users, MessageSquare, MapPin, Ban } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function AdminDocumentation() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-bold mb-2">System Documentation</h1>
        <p className="text-muted-foreground">
          Learn how the reservation system works and how to configure it for optimal performance.
        </p>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
          <TabsTrigger value="flow-control" data-testid="tab-flow-control">Flow Control</TabsTrigger>
          <TabsTrigger value="scheduling" data-testid="tab-scheduling">Scheduling</TabsTrigger>
          <TabsTrigger value="messages" data-testid="tab-messages">Messages</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <Card data-testid="card-how-it-works">
            <CardHeader>
              <CardTitle className="flex items-center gap-2" data-testid="title-how-it-works">
                <AlertCircle className="w-5 h-5" />
                How It Works
              </CardTitle>
              <CardDescription data-testid="description-how-it-works">
                Understanding the reservation availability engine
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                The reservation system uses multiple layers of configuration to determine when customers can book:
              </p>
              
              <div className="space-y-3 pl-4 border-l-2 border-primary/20">
                <div>
                  <h4 className="font-semibold mb-1">1. Meal Periods</h4>
                  <p className="text-sm text-muted-foreground">
                    Define time ranges for different services (breakfast, lunch, dinner) at each location.
                    Example: Dinner at J's Restaurant runs from 17:00 to 22:00.
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold mb-1">2. Operating Hours</h4>
                  <p className="text-sm text-muted-foreground">
                    Control which days each meal period is available. For example, you might only serve
                    brunch on weekends or close on Mondays.
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold mb-1">3. Flow Controls</h4>
                  <p className="text-sm text-muted-foreground">
                    Pace reservations by limiting how many covers (guests) can be seated during each 15-minute
                    interval and optionally setting daily maximums.
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold mb-1">4. Turn Times</h4>
                  <p className="text-sm text-muted-foreground">
                    Set expected dining duration by party size and meal period. A party of 2 might need 90 minutes
                    for dinner but only 60 minutes for lunch.
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold mb-1">5. Private Events</h4>
                  <p className="text-sm text-muted-foreground">
                    Block specific meal periods on specific dates for private events, preventing public reservations
                    during those times.
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold mb-1">6. Reservation Close Times</h4>
                  <p className="text-sm text-muted-foreground">
                    Prevent last-minute bookings by setting a cutoff time before the location closes.
                    Example: Stop accepting dinner reservations at 21:00 even though dinner service runs until 22:00.
                  </p>
                </div>
              </div>

              <Alert data-testid="alert-overview-important">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle data-testid="alert-title-overview-important">Important</AlertTitle>
                <AlertDescription data-testid="alert-description-overview-important">
                  The system checks all these layers in order. If any layer blocks availability,
                  customers won't see time slots for that period.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Flow Control Tab */}
        <TabsContent value="flow-control" className="space-y-6">
          <Card data-testid="card-flow-controls">
            <CardHeader>
              <CardTitle className="flex items-center gap-2" data-testid="title-flow-controls">
                <Users className="w-5 h-5" />
                Flow Controls
              </CardTitle>
              <CardDescription data-testid="description-flow-controls">
                Pace reservations to match kitchen and service capacity
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Max Covers Per Interval</h4>
                <p className="text-sm text-muted-foreground mb-3">
                  Controls how many guests can be seated every 15 minutes. This prevents overwhelming
                  your kitchen and service staff with too many simultaneous arrivals.
                </p>
                <div className="bg-muted p-3 rounded-md text-sm">
                  <strong>Example:</strong> If you set max covers per interval to 20, and there are already
                  18 covers booked for 18:00, the system will only allow parties totaling 2 or fewer guests
                  to book that time slot.
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Max Daily Covers (Optional)</h4>
                <p className="text-sm text-muted-foreground mb-3">
                  Sets a hard limit on total guests per day. Useful for special events or capacity-constrained
                  locations. Leave blank for no daily limit.
                </p>
                <div className="bg-muted p-3 rounded-md text-sm">
                  <strong>Example:</strong> Set max daily covers to 150 for a small dining room to ensure
                  you never exceed total capacity, regardless of how bookings are distributed throughout the day.
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Meal Period Specific Flow Controls</h4>
                <p className="text-sm text-muted-foreground mb-3">
                  You can create different flow controls for different meal periods at the same location.
                  This allows you to pace lunch service differently than dinner service.
                </p>
                <div className="bg-muted p-3 rounded-md text-sm">
                  <strong>Example:</strong> J's Restaurant might handle 30 covers per interval at lunch
                  (faster turnover) but only 20 covers per interval at dinner (more leisurely service).
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-turn-times">
            <CardHeader>
              <CardTitle className="flex items-center gap-2" data-testid="title-turn-times">
                <Clock className="w-5 h-5" />
                Turn Times
              </CardTitle>
              <CardDescription data-testid="description-turn-times">
                Expected dining duration by party size and meal period
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Turn times tell the system how long to block a table for each reservation. This ensures
                tables aren't double-booked and helps calculate actual capacity.
              </p>

              <div className="bg-muted p-3 rounded-md text-sm space-y-2">
                <strong>Common Patterns:</strong>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Breakfast: 45-60 minutes (quick service)</li>
                  <li>Lunch: 60-75 minutes (moderate pace)</li>
                  <li>Dinner: 90-120 minutes (leisurely service)</li>
                  <li>Larger parties (6+) typically need 15-30 minutes more</li>
                </ul>
              </div>

              <Alert data-testid="alert-turn-times-best-practice">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle data-testid="alert-title-turn-times-best-practice">Best Practice</AlertTitle>
                <AlertDescription data-testid="alert-description-turn-times-best-practice">
                  Review actual table turn data periodically and adjust these settings to match your
                  real-world service patterns. Too short and you risk double-booking; too long and
                  you leave capacity unused.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Scheduling Tab */}
        <TabsContent value="scheduling" className="space-y-6">
          <Card data-testid="card-meal-periods-operating-hours">
            <CardHeader>
              <CardTitle className="flex items-center gap-2" data-testid="title-meal-periods-operating-hours">
                <Calendar className="w-5 h-5" />
                Meal Periods & Operating Hours
              </CardTitle>
              <CardDescription data-testid="description-meal-periods-operating-hours">
                Define when your locations are open for service
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Meal Periods</h4>
                <p className="text-sm text-muted-foreground mb-3">
                  Each location can have multiple meal periods (breakfast, brunch, lunch, dinner, etc.).
                  Meal periods define the time range when that service is offered.
                </p>
                <div className="bg-muted p-3 rounded-md text-sm">
                  <strong>Example:</strong> The Knoll might have:
                  <ul className="list-disc list-inside ml-2 mt-1">
                    <li>Brunch: 10:00 - 14:00</li>
                    <li>Dinner: 17:00 - 21:00</li>
                  </ul>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Operating Hours</h4>
                <p className="text-sm text-muted-foreground mb-3">
                  For each meal period, specify which days of the week it's available. This gives you
                  fine-grained control over your weekly schedule.
                </p>
                <div className="bg-muted p-3 rounded-md text-sm">
                  <strong>Example:</strong> You might serve:
                  <ul className="list-disc list-inside ml-2 mt-1">
                    <li>Brunch: Only Saturday and Sunday</li>
                    <li>Lunch: Tuesday through Friday</li>
                    <li>Dinner: Wednesday through Sunday</li>
                  </ul>
                </div>
              </div>

              <Alert data-testid="alert-operating-hours-important">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle data-testid="alert-title-operating-hours-important">Important</AlertTitle>
                <AlertDescription data-testid="alert-description-operating-hours-important">
                  If you don't create an operating hours entry for a meal period, it will be treated
                  as closed on all days. Always configure operating hours after creating a meal period.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          <Card data-testid="card-private-events">
            <CardHeader>
              <CardTitle className="flex items-center gap-2" data-testid="title-private-events">
                <Ban className="w-5 h-5" />
                Private Events
              </CardTitle>
              <CardDescription data-testid="description-private-events">
                Block specific time periods for private events
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                When you have a private event, you can block the entire meal period at a location
                for a specific date. This prevents public reservations while allowing you to show
                a custom message to customers.
              </p>

              <div className="bg-muted p-3 rounded-md text-sm space-y-2">
                <strong>How It Works:</strong>
                <ol className="list-decimal list-inside space-y-1 ml-2">
                  <li>Select the location (e.g., The Pavilion)</li>
                  <li>Select the meal period to block (e.g., Dinner)</li>
                  <li>Choose the date (e.g., December 25, 2025)</li>
                  <li>Set start and end times (e.g., 17:00 - 22:00)</li>
                  <li>Add a custom message (e.g., "Reserved for private wedding reception")</li>
                </ol>
              </div>

              <Alert data-testid="alert-private-events-customer-experience">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle data-testid="alert-title-private-events-customer-experience">Customer Experience</AlertTitle>
                <AlertDescription data-testid="alert-description-private-events-customer-experience">
                  When customers try to book during a private event, they'll see your custom message
                  instead of available time slots. This helps manage expectations and can direct them
                  to alternative options.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          <Card data-testid="card-reservation-close-times">
            <CardHeader>
              <CardTitle className="flex items-center gap-2" data-testid="title-reservation-close-times">
                <MapPin className="w-5 h-5" />
                Reservation Close Times
              </CardTitle>
              <CardDescription data-testid="description-reservation-close-times">
                Prevent last-minute bookings by setting cutoff times
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Set a time before closing when you stop accepting new reservations. This gives your
                team time to prepare for closing and prevents extremely late arrivals.
              </p>

              <div className="bg-muted p-3 rounded-md text-sm">
                <strong>Example:</strong> If dinner service runs until 22:00 but you set the reservation
                close time to 21:00, customers won't be able to book tables after 21:00. This ensures
                guests have time to dine and your staff can close on schedule.
              </div>

              <Alert data-testid="alert-close-times-best-practice">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle data-testid="alert-title-close-times-best-practice">Best Practice</AlertTitle>
                <AlertDescription data-testid="alert-description-close-times-best-practice">
                  Set the close time at least as long as your longest turn time before actual closing.
                  If dinner turn times are 90-120 minutes, close reservations 90-120 minutes before
                  the location closes.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Messages Tab */}
        <TabsContent value="messages" className="space-y-6">
          <Card data-testid="card-custom-messages">
            <CardHeader>
              <CardTitle className="flex items-center gap-2" data-testid="title-custom-messages">
                <MessageSquare className="w-5 h-5" />
                Custom Messages
              </CardTitle>
              <CardDescription data-testid="description-custom-messages">
                Communicate availability status to customers
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                The system automatically detects why reservations aren't available and shows the
                appropriate custom message. You can configure three types of messages per experience:
              </p>

              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Closed Message</h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    Shown when the location is closed for the selected date (no operating hours defined
                    or day is marked as closed).
                  </p>
                  <div className="bg-muted p-3 rounded-md text-sm">
                    <strong>Example:</strong> "J's Restaurant is closed on Mondays. Please select a
                    different date or visit our other locations."
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Fully Booked Message</h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    Shown when the location is open but all time slots are already reserved (reached
                    flow control limits or no tables available).
                  </p>
                  <div className="bg-muted p-3 rounded-md text-sm">
                    <strong>Example:</strong> "All tables are reserved for this date. Please try a
                    different date or join our waitlist to be notified of cancellations."
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold mb-2">Private Event Message</h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    Shown when a private event blocks the selected meal period. This is set individually
                    for each private event (not in the experience settings).
                  </p>
                  <div className="bg-muted p-3 rounded-md text-sm">
                    <strong>Example:</strong> "The Pavilion is reserved for a private wedding reception
                    on this date. Dinner service will be available at our other locations."
                  </div>
                </div>
              </div>

              <Alert data-testid="alert-message-priority">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle data-testid="alert-title-message-priority">Message Priority</AlertTitle>
                <AlertDescription data-testid="alert-description-message-priority">
                  The system shows messages in this order: Private Event → Closed → Fully Booked.
                  If multiple conditions apply, customers see the highest priority message.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          <Card data-testid="card-writing-effective-messages">
            <CardHeader>
              <CardTitle data-testid="title-writing-effective-messages">Writing Effective Messages</CardTitle>
              <CardDescription data-testid="description-writing-effective-messages">
                Tips for clear customer communication
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <h4 className="font-semibold text-sm">Do:</h4>
                <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                  <li>Be specific about why reservations aren't available</li>
                  <li>Suggest alternatives (different dates, other locations, waitlist)</li>
                  <li>Keep messages concise and friendly</li>
                  <li>Include contact information if customers have questions</li>
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-sm">Don't:</h4>
                <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                  <li>Leave messages blank (always provide helpful context)</li>
                  <li>Use technical jargon or system terminology</li>
                  <li>Make promises you can't keep ("call us and we'll fit you in")</li>
                  <li>Forget to update messages for seasonal changes or special events</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
