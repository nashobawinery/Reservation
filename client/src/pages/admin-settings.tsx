import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Upload, X, Building2, Image } from "lucide-react";
import type { SiteSettings, InsertSiteSettings } from "@shared/schema";
import { insertSiteSettingsSchema } from "@shared/schema";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";

export default function AdminSettings() {
  const { toast } = useToast();
  const [headerImageURL, setHeaderImageURL] = useState<string | null>(null);
  const [uploadingHeader, setUploadingHeader] = useState(false);

  const { data: settings, isLoading } = useQuery<SiteSettings>({
    queryKey: ["/api/settings"],
  });

  const form = useForm<InsertSiteSettings>({
    resolver: zodResolver(insertSiteSettingsSchema),
    values: settings ? {
      headerTitle: settings.headerTitle,
      headerSubtitle: settings.headerSubtitle,
      headerImageUrl: settings.headerImageUrl || "",
      companyName: settings.companyName || "",
      companyAddress: settings.companyAddress || "",
      companyCity: settings.companyCity || "",
      companyState: settings.companyState || "",
      companyZipCode: settings.companyZipCode || "",
      companyPhone: settings.companyPhone || "",
      companyEmail: settings.companyEmail || "",
      companyWebsite: settings.companyWebsite || "",
    } : {
      headerTitle: "",
      headerSubtitle: "",
      headerImageUrl: "",
      companyName: "",
      companyAddress: "",
      companyCity: "",
      companyState: "",
      companyZipCode: "",
      companyPhone: "",
      companyEmail: "",
      companyWebsite: "",
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: InsertSiteSettings) => {
      if (headerImageURL !== null) {
        await apiRequest("PUT", "/api/settings/image", { headerImageURL: headerImageURL || "" });
      }
      
      const settingsData = { ...data };
      if (headerImageURL !== null) {
        delete settingsData.headerImageUrl;
      }
      await apiRequest("PUT", "/api/settings", settingsData);
      
      setHeaderImageURL(null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      toast({
        title: "Settings Updated",
        description: "Site settings have been updated successfully",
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

  const onSubmit = (data: InsertSiteSettings) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl md:text-4xl font-semibold mb-2">Site Settings</h1>
        <p className="text-muted-foreground">
          Manage your website's branding and company information
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Tabs defaultValue="branding" className="space-y-6">
            <TabsList>
              <TabsTrigger value="branding" className="gap-2" data-testid="tab-branding">
                <Image className="w-4 h-4" />
                Branding
              </TabsTrigger>
              <TabsTrigger value="company" className="gap-2" data-testid="tab-company">
                <Building2 className="w-4 h-4" />
                Company Info
              </TabsTrigger>
            </TabsList>

            <TabsContent value="branding" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Header Settings</CardTitle>
                  <CardDescription>
                    Customize the main header that appears on your landing page
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="headerTitle"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Header Title *</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Nashoba Valley Winery" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="input-header-title"
                          />
                        </FormControl>
                        <FormDescription>
                          The main title displayed in the header
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="headerSubtitle"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Header Subtitle *</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Experience the finest wines and dining" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="input-header-subtitle"
                            rows={2}
                          />
                        </FormControl>
                        <FormDescription>
                          A brief subtitle or tagline for your winery
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="space-y-4 rounded-md border p-4">
                    <div>
                      <h3 className="text-sm font-medium mb-2">Header Background Image</h3>
                      <p className="text-sm text-muted-foreground mb-4">Upload header background image (max 10MB)</p>
                    </div>

                    <div className="space-y-3">
                      {settings?.headerImageUrl && !headerImageURL ? (
                        <div className="flex items-center gap-2">
                          <img 
                            src={settings.headerImageUrl} 
                            alt="Header" 
                            className="w-32 h-20 object-cover rounded-md border"
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => {
                              setHeaderImageURL("");
                              toast({
                                title: "Image will be removed",
                                description: "Save the form to confirm deletion",
                              });
                            }}
                            data-testid="button-delete-header-image"
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      ) : uploadingHeader ? (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Uploading...
                        </div>
                      ) : headerImageURL ? (
                        <div className="flex items-center gap-2">
                          <img 
                            src={headerImageURL} 
                            alt="Header" 
                            className="w-32 h-20 object-cover rounded-md border"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setHeaderImageURL(null)}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      ) : (
                        <ObjectUploader
                          maxNumberOfFiles={1}
                          maxFileSize={10485760}
                          onGetUploadParameters={async () => {
                            setUploadingHeader(true);
                            const response = await apiRequest("POST", "/api/objects/upload", {});
                            const data = await response.json();
                            return { method: "PUT" as const, url: data.uploadURL };
                          }}
                          onComplete={(result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
                            setUploadingHeader(false);
                            if (result.successful && result.successful.length > 0) {
                              const uploadedFile = result.successful[0];
                              if (uploadedFile.uploadURL) {
                                setHeaderImageURL(uploadedFile.uploadURL);
                                toast({
                                  title: "Image Uploaded",
                                  description: "Header image uploaded successfully",
                                });
                              }
                            }
                          }}
                          variant="outline"
                          size="sm"
                        >
                          <Upload className="w-3 h-3 mr-2" />
                          Upload Header Image
                        </ObjectUploader>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="company" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Company Information</CardTitle>
                  <CardDescription>
                    Your business contact details and address
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="companyName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Name</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Nashoba Valley Winery" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="input-company-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="companyAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Street Address</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="100 Winery Lane" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="input-company-address"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="companyCity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>City</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Bolton" 
                              {...field} 
                              value={field.value || ""}
                              data-testid="input-company-city"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="companyState"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>State</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="MA" 
                              {...field} 
                              value={field.value || ""}
                              data-testid="input-company-state"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="companyZipCode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Zip Code</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="01740" 
                              {...field} 
                              value={field.value || ""}
                              data-testid="input-company-zip"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="companyPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="(978) 779-5521" 
                              {...field} 
                              value={field.value || ""}
                              data-testid="input-company-phone"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="companyEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Address</FormLabel>
                          <FormControl>
                            <Input 
                              type="email"
                              placeholder="info@nashobavalleywinery.com" 
                              {...field} 
                              value={field.value || ""}
                              data-testid="input-company-email"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="companyWebsite"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website URL</FormLabel>
                        <FormControl>
                          <Input 
                            type="url"
                            placeholder="https://www.nashobavalleywinery.com" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="input-company-website"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end gap-2">
            <Button 
              type="submit" 
              disabled={updateMutation.isPending}
              data-testid="button-save-settings"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Settings"
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
