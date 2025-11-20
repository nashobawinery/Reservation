import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Users, Clock, Calendar, Gauge, Timer, CalendarOff } from "lucide-react";
import type { Location } from "@shared/schema";

export default function AdminLocationDetail() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const locationId = params.id;

  const { data: location, isLoading } = useQuery<Location>({
    queryKey: ["/api/locations", locationId],
    enabled: !!locationId,
  });

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="h-8 bg-muted rounded animate-pulse w-1/3" />
        <div className="h-64 bg-muted rounded animate-pulse" />
      </div>
    );
  }

  if (!location) {
    return (
      <div className="space-y-8">
        <Button
          variant="ghost"
          onClick={() => setLocation("/admin/locations")}
          data-testid="button-back-to-locations"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Locations
        </Button>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Location not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <Button
            variant="ghost"
            onClick={() => setLocation("/admin/locations")}
            data-testid="button-back-to-locations"
            className="mb-2 -ml-2"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Locations
          </Button>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold">{location.name}</h1>
          {location.description && (
            <p className="text-muted-foreground">{location.description}</p>
          )}
        </div>
      </div>

      <Tabs defaultValue="tables" className="space-y-6">
        <TabsList data-testid="tabs-location-detail">
          <TabsTrigger value="tables" data-testid="tab-tables">
            <Users className="w-3 h-3 mr-2" />
            Tables
          </TabsTrigger>
          <TabsTrigger value="service-periods" data-testid="tab-service-periods">
            <Clock className="w-3 h-3 mr-2" />
            Service Periods
          </TabsTrigger>
          <TabsTrigger value="operating-hours" data-testid="tab-operating-hours">
            <Calendar className="w-3 h-3 mr-2" />
            Operating Hours
          </TabsTrigger>
          <TabsTrigger value="flow-controls" data-testid="tab-flow-controls">
            <Gauge className="w-3 h-3 mr-2" />
            Flow Controls
          </TabsTrigger>
          <TabsTrigger value="turn-times" data-testid="tab-turn-times">
            <Timer className="w-3 h-3 mr-2" />
            Turn Times
          </TabsTrigger>
          <TabsTrigger value="private-events" data-testid="tab-private-events">
            <CalendarOff className="w-3 h-3 mr-2" />
            Private Events
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tables">
          <TablesTab locationId={locationId!} />
        </TabsContent>

        <TabsContent value="service-periods">
          <ServicePeriodsTab locationId={locationId!} />
        </TabsContent>

        <TabsContent value="operating-hours">
          <OperatingHoursTab locationId={locationId!} />
        </TabsContent>

        <TabsContent value="flow-controls">
          <FlowControlsTab locationId={locationId!} />
        </TabsContent>

        <TabsContent value="turn-times">
          <TurnTimesTab locationId={locationId!} />
        </TabsContent>

        <TabsContent value="private-events">
          <PrivateEventsTab locationId={locationId!} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Tab component placeholders - we'll implement these next
function TablesTab({ locationId }: { locationId: string }) {
  return <div>Tables for location {locationId} - Coming soon</div>;
}

function ServicePeriodsTab({ locationId }: { locationId: string }) {
  return <div>Service Periods for location {locationId} - Coming soon</div>;
}

function OperatingHoursTab({ locationId }: { locationId: string }) {
  return <div>Operating Hours for location {locationId} - Coming soon</div>;
}

function FlowControlsTab({ locationId }: { locationId: string }) {
  return <div>Flow Controls for location {locationId} - Coming soon</div>;
}

function TurnTimesTab({ locationId }: { locationId: string }) {
  return <div>Turn Times for location {locationId} - Coming soon</div>;
}

function PrivateEventsTab({ locationId }: { locationId: string }) {
  return <div>Private Events for location {locationId} - Coming soon</div>;
}
