import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Loader2, Users, Pause, Play } from "lucide-react";
import type { Location, LocationTable, InsertLocationTable, InsertLocation } from "@shared/schema";
import { insertLocationTableSchema, insertLocationSchema } from "@shared/schema";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Settings } from "lucide-react";

export default function AdminLocations() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLocationDialogOpen, setIsLocationDialogOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<LocationTable | null>(null);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [selectedLocationId, setSelectedLocationId] = useState<string>("");

  const { data: locations, isLoading: locationsLoading } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  const { data: allTables, isLoading: tablesLoading } = useQuery<LocationTable[]>({
    queryKey: ["/api/location-tables"],
  });

  const handleEdit = (table: LocationTable) => {
    setEditingTable(table);
    setSelectedLocationId(table.locationId);
    setIsDialogOpen(true);
  };

  const handleAdd = (locationId: string) => {
    setEditingTable(null);
    setSelectedLocationId(locationId);
    setIsDialogOpen(true);
  };

  const handleEditLocation = (location: Location) => {
    setEditingLocation(location);
    setIsLocationDialogOpen(true);
  };

  const handleCreateLocation = () => {
    setEditingLocation(null);
    setIsLocationDialogOpen(true);
  };

  const groupedTables = allTables?.reduce((acc, table) => {
    if (!acc[table.locationId]) {
      acc[table.locationId] = [];
    }
    acc[table.locationId].push(table);
    return acc;
  }, {} as Record<string, LocationTable[]>) || {};

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold mb-2">Locations & Tables</h1>
          <p className="text-muted-foreground">Manage dining locations and their table inventory</p>
        </div>
        <Button
          onClick={handleCreateLocation}
          data-testid="button-create-location"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Location
        </Button>
      </div>

      {locationsLoading || tablesLoading ? (
        <div className="grid gap-6">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="h-6 bg-muted rounded animate-pulse w-1/3" />
              </CardHeader>
              <CardContent>
                <div className="h-20 bg-muted rounded animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : locations && locations.length > 0 ? (
        <div className="grid gap-6">
          {locations.map((location) => (
            <Card key={location.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">{location.name}</CardTitle>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleEditLocation(location)}
                      size="sm"
                      variant="outline"
                      data-testid={`button-edit-location-${location.id}`}
                    >
                      <Settings className="w-3 h-3 mr-2" />
                      Settings
                    </Button>
                    <Button
                      onClick={() => handleAdd(location.id)}
                      size="sm"
                      data-testid={`button-add-table-${location.id}`}
                    >
                      <Plus className="w-3 h-3 mr-2" />
                      Add Table
                    </Button>
                  </div>
                </div>
                {location.description && (
                  <p className="text-sm text-muted-foreground">{location.description}</p>
                )}
              </CardHeader>
              <CardContent>
                {groupedTables[location.id]?.length > 0 ? (
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {groupedTables[location.id].map((table) => (
                      <TableCard
                        key={table.id}
                        table={table}
                        allTables={groupedTables[location.id] || []}
                        onEdit={handleEdit}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No tables configured for this location</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-muted-foreground">No locations found</p>
          </CardContent>
        </Card>
      )}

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
            locationId={selectedLocationId}
            allTables={selectedLocationId ? groupedTables[selectedLocationId] || [] : []}
            onSuccess={() => {
              setIsDialogOpen(false);
              setEditingTable(null);
              setSelectedLocationId("");
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={isLocationDialogOpen} onOpenChange={setIsLocationDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingLocation ? "Edit Location Settings" : "Create New Location"}</DialogTitle>
            <DialogDescription>
              {editingLocation ? "Update location configuration including reservation close time" : "Add a new dining location to the system"}
            </DialogDescription>
          </DialogHeader>
          <LocationForm
            location={editingLocation}
            onSuccess={() => {
              setIsLocationDialogOpen(false);
              setEditingLocation(null);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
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
            render={({ field }) => (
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
                            }
                          }}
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

function LocationForm({ location, onSuccess }: { location: Location | null; onSuccess: () => void }) {
  const { toast } = useToast();

  const form = useForm<InsertLocation>({
    resolver: zodResolver(insertLocationSchema),
    defaultValues: location
      ? {
          name: location.name,
          description: location.description || "",
          address: location.address || "",
          reservationCloseTime: location.reservationCloseTime || "",
          isActive: location.isActive,
        }
      : {
          name: "",
          description: "",
          address: "",
          reservationCloseTime: "",
          isActive: true,
        },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: InsertLocation) => {
      if (location) {
        const response = await apiRequest("PATCH", `/api/locations/${location.id}`, data);
        return response.json();
      }
      const response = await apiRequest("POST", "/api/locations", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      toast({
        title: location ? "Location Updated" : "Location Created",
        description: `Location has been ${location ? "updated" : "created"} successfully`,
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

  const onSubmit = (data: InsertLocation) => {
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
              <FormLabel>Location Name *</FormLabel>
              <FormControl>
                <Input placeholder="J's Restaurant" {...field} data-testid="input-location-name" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Input
                  placeholder="Fine dining with seasonal menu"
                  {...field}
                  value={field.value || ""}
                  data-testid="input-location-description"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="reservationCloseTime"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reservation Close Time</FormLabel>
              <FormControl>
                <Input
                  placeholder="19:30"
                  {...field}
                  value={field.value || ""}
                  data-testid="input-reservation-close-time"
                />
              </FormControl>
              <FormDescription>
                Last reservation time (HH:MM format). Leave empty to use meal period closing times. Example: "19:30" to stop taking reservations at 7:30 PM even if the restaurant closes at 8:00 PM.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-3">
          <Button
            type="submit"
            disabled={saveMutation.isPending}
            data-testid="button-save-location"
          >
            {saveMutation.isPending ? (
              <>
                <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Update Location"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
