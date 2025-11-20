import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Users, Clock, Calendar, Gauge, Timer, CalendarOff, Plus, Pencil, Trash2, Loader2, Pause, Play } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Location, LocationTable, InsertLocationTable, MealPeriod, InsertMealPeriod } from "@shared/schema";
import { insertLocationTableSchema, insertMealPeriodSchema } from "@shared/schema";

const MEAL_PERIOD_NAMES = ["breakfast", "lunch", "dinner", "brunch"];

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

// Tables Tab - Table management for this location
function TablesTab({ locationId }: { locationId: string }) {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<LocationTable | null>(null);

  const { data: allTables, isLoading: tablesLoading } = useQuery<LocationTable[]>({
    queryKey: ["/api/location-tables"],
  });

  const tables = allTables?.filter(t => t.locationId === locationId) || [];

  const handleEdit = (table: LocationTable) => {
    setEditingTable(table);
    setIsDialogOpen(true);
  };

  const handleAdd = () => {
    setEditingTable(null);
    setIsDialogOpen(true);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Tables</CardTitle>
            <Button
              onClick={handleAdd}
              data-testid="button-add-table"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Table
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {tablesLoading ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-24 bg-muted rounded animate-pulse" />
              ))}
            </div>
          ) : tables.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {tables.map((table) => (
                <TableCard
                  key={table.id}
                  table={table}
                  allTables={tables}
                  onEdit={handleEdit}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>No tables configured for this location</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingTable ? "Edit Table" : "Add New Table"}
            </DialogTitle>
            <DialogDescription>
              {editingTable
                ? "Update table configuration"
                : "Add a new table to this location"}
            </DialogDescription>
          </DialogHeader>
          <TableForm
            table={editingTable}
            locationId={locationId}
            allTables={tables}
            onSuccess={() => {
              setIsDialogOpen(false);
              setEditingTable(null);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

function TableCard({ 
  table, 
  allTables,
  onEdit 
}: { 
  table: LocationTable; 
  allTables: LocationTable[];
  onEdit: (table: LocationTable) => void;
}) {
  const { toast } = useToast();

  const pauseMutation = useMutation<LocationTable, Error, void>({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", `/api/location-tables/${table.id}/toggle-pause`, {});
      return await res.json();
    },
    onSuccess: (updatedTable: LocationTable) => {
      queryClient.invalidateQueries({ queryKey: ["/api/location-tables"] });
      toast({
        title: updatedTable.isPaused ? "Table Paused" : "Table Unpaused",
        description: `Table ${table.tableLabel} is now ${updatedTable.isPaused ? 'paused' : 'available'} for reservations`,
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/location-tables/${table.id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/location-tables"] });
      toast({
        title: "Table Deleted",
        description: "The table has been deleted successfully",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Delete Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const combinedWithTables = allTables.filter(t => 
    table.combinableWith?.includes(t.id)
  );

  const totalCombinedCapacity = combinedWithTables.length > 0
    ? table.maxCapacity + combinedWithTables.reduce((sum, t) => sum + t.maxCapacity, 0)
    : null;

  return (
    <div className="border rounded-md p-4 space-y-3 hover-elevate">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="text-sm font-semibold">
              Table {table.tableLabel}
            </Badge>
            {!table.isActive && (
              <Badge variant="secondary">Inactive</Badge>
            )}
            {table.isPaused && (
              <Badge variant="secondary">Paused</Badge>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="w-3 h-3" />
            <span>{table.minCapacity}-{table.maxCapacity} people</span>
          </div>
          {combinedWithTables.length > 0 && (
            <div className="mt-2 text-xs text-muted-foreground">
              <span className="font-medium">Combines with:</span> {combinedWithTables.map(t => t.tableLabel).join(", ")}
              {totalCombinedCapacity && (
                <span className="ml-1">(up to {totalCombinedCapacity} people)</span>
              )}
            </div>
          )}
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onEdit(table)}
            data-testid={`button-edit-table-${table.id}`}
          >
            <Pencil className="w-3 h-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => pauseMutation.mutate()}
            disabled={pauseMutation.isPending}
            data-testid={`button-pause-table-${table.id}`}
            title={table.isPaused ? "Unpause table" : "Pause table"}
          >
            {pauseMutation.isPending ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : table.isPaused ? (
              <Play className="w-3 h-3" />
            ) : (
              <Pause className="w-3 h-3" />
            )}
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                data-testid={`button-delete-table-${table.id}`}
              >
                <Trash2 className="w-3 h-3 text-destructive" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Table {table.tableLabel}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete this table. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => deleteMutation.mutate()}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {deleteMutation.isPending ? (
                    <>
                      <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    "Delete"
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
}

function TableForm({ 
  table, 
  locationId, 
  allTables,
  onSuccess 
}: { 
  table: LocationTable | null; 
  locationId: string;
  allTables: LocationTable[];
  onSuccess: () => void;
}) {
  const { toast } = useToast();

  const form = useForm<InsertLocationTable>({
    resolver: zodResolver(insertLocationTableSchema),
    defaultValues: table ? {
      locationId: table.locationId,
      tableLabel: table.tableLabel,
      minCapacity: table.minCapacity,
      maxCapacity: table.maxCapacity,
      combinableWith: table.combinableWith || [],
      isActive: table.isActive,
    } : {
      locationId: locationId,
      tableLabel: "",
      minCapacity: 2,
      maxCapacity: 4,
      combinableWith: [],
      isActive: true,
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: InsertLocationTable) => {
      if (table) {
        await apiRequest("PATCH", `/api/location-tables/${table.id}`, data);
      } else {
        await apiRequest("POST", "/api/location-tables", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/location-tables"] });
      toast({
        title: table ? "Table Updated" : "Table Created",
        description: `The table has been ${table ? "updated" : "created"} successfully`,
      });
      onSuccess();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Save Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertLocationTable) => {
    saveMutation.mutate(data);
  };

  const availableTablesForCombination = allTables.filter(t => 
    !table || t.id !== table.id
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="tableLabel"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Table Label *</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  placeholder="1, 2A, PT10, etc."
                  maxLength={5}
                  data-testid="input-table-label"
                />
              </FormControl>
              <FormDescription>
                Alphanumeric identifier (max 5 characters)
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="minCapacity"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Min Capacity *</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="number"
                    min={1}
                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                    data-testid="input-min-capacity"
                  />
                </FormControl>
                <FormDescription>
                  Minimum party size
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="maxCapacity"
            render={({ field}) => (
              <FormItem>
                <FormLabel>Max Capacity *</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="number"
                    min={1}
                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                    data-testid="input-max-capacity"
                  />
                </FormControl>
                <FormDescription>
                  Maximum party size
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {availableTablesForCombination.length > 0 && (
          <FormField
            control={form.control}
            name="combinableWith"
            render={({ field }) => {
              const selectedTables = availableTablesForCombination.filter(t => 
                field.value?.includes(t.id)
              );
              const minCapacity = form.watch("minCapacity") || 0;
              const maxCapacity = form.watch("maxCapacity") || 0;
              const combinedMinCapacity = selectedTables.length > 0
                ? minCapacity + selectedTables.reduce((sum, t) => sum + t.minCapacity, 0)
                : null;
              const combinedMaxCapacity = selectedTables.length > 0
                ? maxCapacity + selectedTables.reduce((sum, t) => sum + t.maxCapacity, 0)
                : null;

              return (
                <FormItem>
                  <FormLabel>Combinable With (Optional)</FormLabel>
                  <FormDescription className="mb-3">
                    Select tables that can be combined with this one for larger parties
                  </FormDescription>
                  <div className="space-y-2">
                    {availableTablesForCombination.map((otherTable) => (
                      <div key={otherTable.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id={`combine-${otherTable.id}`}
                          checked={field.value?.includes(otherTable.id) || false}
                          onChange={(e) => {
                            const currentValue = field.value || [];
                            if (e.target.checked) {
                              field.onChange([...currentValue, otherTable.id]);
                            } else {
                              field.onChange(currentValue.filter(id => id !== otherTable.id));
                            } }}
                          className="rounded border-input"
                          data-testid={`checkbox-combine-${otherTable.id}`}
                        />
                        <label htmlFor={`combine-${otherTable.id}`} className="text-sm">
                          Table {otherTable.tableLabel} ({otherTable.minCapacity}-{otherTable.maxCapacity} people)
                        </label>
                      </div>
                    ))}
                  </div>
                  {combinedMinCapacity && combinedMaxCapacity && (
                    <div className="mt-3 p-3 bg-muted rounded-md text-sm">
                      <span className="font-medium">Combined capacity:</span>{" "}
                      {combinedMinCapacity}-{combinedMaxCapacity} people
                    </div>
                  )}
                  <FormMessage />
                </FormItem>
              );
            }}
          />
        )}

        <div className="flex justify-end gap-3">
          <Button
            type="submit"
            disabled={saveMutation.isPending}
            data-testid="button-save-table"
          >
            {saveMutation.isPending ? (
              <>
                <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              table ? "Update Table" : "Create Table"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}

// Service Periods Tab (formerly Meal Periods) - Service period management for this location
function ServicePeriodsTab({ locationId }: { locationId: string }) {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState<MealPeriod | null>(null);

  const { data: allPeriods, isLoading: periodsLoading } = useQuery<MealPeriod[]>({
    queryKey: ["/api/meal-periods"],
  });

  const periods = allPeriods?.filter(p => p.locationId === locationId) || [];

  const handleEdit = (period: MealPeriod) => {
    setEditingPeriod(period);
    setIsDialogOpen(true);
  };

  const handleAdd = () => {
    setEditingPeriod(null);
    setIsDialogOpen(true);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Service Periods</CardTitle>
            <Button
              onClick={handleAdd}
              data-testid="button-add-service-period"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Service Period
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {periodsLoading ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-24 bg-muted rounded animate-pulse" />
              ))}
            </div>
          ) : periods.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {periods.map((period) => (
                <ServicePeriodCard
                  key={period.id}
                  period={period}
                  onEdit={handleEdit}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>No service periods configured for this location</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingPeriod ? "Edit Service Period" : "Add New Service Period"}
            </DialogTitle>
            <DialogDescription>
              {editingPeriod
                ? "Update service period configuration"
                : "Add a new service period to this location"}
            </DialogDescription>
          </DialogHeader>
          <ServicePeriodForm
            period={editingPeriod}
            locationId={locationId}
            onSuccess={() => {
              setIsDialogOpen(false);
              setEditingPeriod(null);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

function ServicePeriodCard({ period, onEdit }: { period: MealPeriod; onEdit: (period: MealPeriod) => void }) {
  const { toast } = useToast();

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/meal-periods/${period.id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meal-periods"] });
      toast({
        title: "Service Period Deleted",
        description: "The service period has been deleted successfully",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Delete Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <div className="border rounded-md p-4 space-y-3 hover-elevate">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="text-sm font-semibold capitalize">
              {period.name}
            </Badge>
            {!period.isActive && (
              <Badge variant="secondary">Inactive</Badge>
            )}
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-3 h-3" />
            <span>{period.startTime} - {period.endTime}</span>
          </div>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onEdit(period)}
            data-testid={`button-edit-service-period-${period.id}`}
          >
            <Pencil className="w-3 h-3" />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                data-testid={`button-delete-service-period-${period.id}`}
              >
                <Trash2 className="w-3 h-3 text-destructive" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {period.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete this service period. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => deleteMutation.mutate()}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {deleteMutation.isPending ? (
                    <>
                      <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    "Delete"
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
}

function ServicePeriodForm({ 
  period, 
  locationId, 
  onSuccess 
}: { 
  period: MealPeriod | null; 
  locationId: string;
  onSuccess: () => void;
}) {
  const { toast } = useToast();

  const form = useForm<InsertMealPeriod>({
    resolver: zodResolver(insertMealPeriodSchema),
    defaultValues: period ? {
      locationId: period.locationId,
      name: period.name,
      startTime: period.startTime,
      endTime: period.endTime,
      isActive: period.isActive,
    } : {
      locationId: locationId,
      name: "lunch",
      startTime: "11:00",
      endTime: "14:00",
      isActive: true,
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: InsertMealPeriod) => {
      if (period) {
        await apiRequest("PATCH", `/api/meal-periods/${period.id}`, data);
      } else {
        await apiRequest("POST", "/api/meal-periods", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/meal-periods"] });
      toast({
        title: period ? "Service Period Updated" : "Service Period Created",
        description: `The service period has been ${period ? "updated" : "created"} successfully`,
      });
      onSuccess();
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Save Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertMealPeriod) => {
    saveMutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Service Period Name *</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger data-testid="select-service-period-name">
                    <SelectValue placeholder="Select service period" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {MEAL_PERIOD_NAMES.map((name) => (
                    <SelectItem key={name} value={name}>
                      <span className="capitalize">{name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="startTime"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Start Time *</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="time"
                    data-testid="input-start-time"
                  />
                </FormControl>
                <FormDescription>
                  Format: HH:MM (24-hour)
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="endTime"
            render={({ field }) => (
              <FormItem>
                <FormLabel>End Time *</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="time"
                    data-testid="input-end-time"
                  />
                </FormControl>
                <FormDescription>
                  Format: HH:MM (24-hour)
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="isActive"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  data-testid="checkbox-is-active"
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Active</FormLabel>
                <FormDescription>
                  Enable this service period for reservations
                </FormDescription>
              </div>
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-3">
          <Button
            type="submit"
            disabled={saveMutation.isPending}
            data-testid="button-save-service-period"
          >
            {saveMutation.isPending ? (
              <>
                <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              period ? "Update Service Period" : "Create Service Period"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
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
