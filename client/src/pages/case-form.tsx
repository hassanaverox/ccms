/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Case Form Page - Create and edit court cases
 * @module pages/case-form
 * @author Averox Ltd Development Team
 */

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useParams, Link, useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ArrowLeft, CalendarIcon, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { cn, formatPKR } from "@/lib/utils";
import { caseStatuses, caseTypes, priorities, litigationStatuses, pakistaniCities, courtTiers } from "@shared/schema";
import type { Lawyer, CaseWithDetails } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const caseFormSchema = z.object({
  caseNumber: z.string().min(1, "Case number is required"),
  title: z.string().min(1, "Title is required"),
  caseType: z.string().min(1, "Case type is required"),
  status: z.string().default("filed"),
  litigationStatus: z.string().default("active"),
  priority: z.string().default("medium"),
  courtTier: z.string().min(1, "Court type is required"),
  courtCity: z.string().min(1, "Court city is required"),
  judgeName: z.string().optional(),
  lawyerId: z.string().optional(),
  lawyerFee: z.string().optional(),
  claimAmount: z.string().optional(),
  filingDate: z.date().optional(),
  nextHearingDate: z.date().optional(),
  description: z.string().optional(),
});

type CaseFormValues = z.infer<typeof caseFormSchema>;

export default function CaseFormPage() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const isEditing = Boolean(params.id);

  const form = useForm<CaseFormValues>({
    resolver: zodResolver(caseFormSchema),
    defaultValues: {
      caseNumber: "",
      title: "",
      caseType: "recovery",
      status: "filed",
      litigationStatus: "active",
      priority: "medium",
      courtTier: "banking_court",
      courtCity: "Karachi",
      judgeName: "",
      lawyerId: "",
      lawyerFee: "",
      claimAmount: "",
      description: "",
    },
  });

  const { data: lawyers = [] } = useQuery<Lawyer[]>({
    queryKey: ["/api/lawyers"],
  });

  const { data: existingCase, isLoading: isCaseLoading } = useQuery<CaseWithDetails>({
    queryKey: ["/api/cases", params.id],
    enabled: isEditing,
  });

  useEffect(() => {
    if (existingCase) {
      form.reset({
        caseNumber: existingCase.caseNumber || "",
        title: existingCase.title || "",
        caseType: existingCase.caseType || "recovery",
        status: existingCase.status || "filed",
        litigationStatus: existingCase.litigationStatus || "active",
        priority: existingCase.priority || "medium",
        courtTier: existingCase.court?.tier || "banking_court",
        courtCity: existingCase.court?.city || "Karachi",
        judgeName: existingCase.judgeName || "",
        lawyerId: existingCase.lawyerId || "",
        lawyerFee: existingCase.lawyerFee?.toString() || "",
        claimAmount: existingCase.claimAmount?.toString() || "",
        description: existingCase.description || "",
        filingDate: existingCase.filingDate ? new Date(existingCase.filingDate) : undefined,
        nextHearingDate: existingCase.nextHearingDate ? new Date(existingCase.nextHearingDate) : undefined,
      });
    }
  }, [existingCase, form]);

  const createMutation = useMutation({
    mutationFn: async (data: CaseFormValues) => {
      return apiRequest("POST", "/api/cases", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases"] });
      toast({
        title: "Case created",
        description: "The case has been successfully created.",
      });
      setLocation("/cases");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create case. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: CaseFormValues) => {
      return apiRequest("PATCH", `/api/cases/${params.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases"] });
      queryClient.invalidateQueries({ queryKey: ["/api/cases", params.id] });
      toast({
        title: "Case updated",
        description: "The case has been successfully updated.",
      });
      setLocation("/cases");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update case. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CaseFormValues) => {
    if (isEditing) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  if (isEditing && isCaseLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/cases">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-semibold">
            {isEditing ? "Edit Case" : "New Case"}
          </h1>
          <p className="text-muted-foreground">
            {isEditing ? "Update case details" : "File a new court case"}
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Case Information</CardTitle>
              <CardDescription>Basic details about the case</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="caseNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Case Number *</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g., BC-2024-0145" 
                          {...field} 
                          data-testid="input-case-number"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="caseType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Case Type *</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-case-type">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {caseTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type.charAt(0).toUpperCase() + type.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Case Title *</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., HBL vs Muhammad Aslam Khan" 
                        {...field} 
                        data-testid="input-case-title"
                      />
                    </FormControl>
                    <FormDescription>
                      Typically in format: Bank Name vs Defendant Name
                    </FormDescription>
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
                      <Textarea 
                        placeholder="Brief description of the case..."
                        className="min-h-24"
                        {...field} 
                        data-testid="input-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-status">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {caseStatuses.map((status) => (
                            <SelectItem key={status} value={status}>
                              {status.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="litigationStatus"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Litigation Status</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-litigation-status">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {litigationStatuses.map((status) => (
                            <SelectItem key={status} value={status}>
                              {status.charAt(0).toUpperCase() + status.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Priority</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-priority">
                            <SelectValue placeholder="Select priority" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {priorities.map((priority) => (
                            <SelectItem key={priority} value={priority}>
                              {priority.charAt(0).toUpperCase() + priority.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Court Details</CardTitle>
              <CardDescription>Information about the court handling this case</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="courtTier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Court Type *</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-court-tier">
                            <SelectValue placeholder="Select court type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="banking_court">Banking Court</SelectItem>
                          <SelectItem value="high_court">High Court</SelectItem>
                          <SelectItem value="supreme_court">Supreme Court</SelectItem>
                          <SelectItem value="civil_court">Civil Court</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="courtCity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Court City *</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g., Karachi, Lahore, Islamabad" 
                          {...field} 
                          data-testid="input-court-city"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="judgeName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Presiding Judge</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g., Justice Rashid Ahmed" 
                        {...field} 
                        data-testid="input-judge-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="filingDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Filing Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                              data-testid="button-filing-date"
                            >
                              {field.value ? format(field.value, "dd/MM/yyyy") : "Select date"}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="nextHearingDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Next Hearing Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                              data-testid="button-next-hearing-date"
                            >
                              {field.value ? format(field.value, "dd/MM/yyyy") : "Select date"}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Financial Details</CardTitle>
              <CardDescription>Claim amount and lawyer fees</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="claimAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Claim Amount (PKR)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number"
                          placeholder="e.g., 15000000" 
                          {...field} 
                          data-testid="input-claim-amount"
                        />
                      </FormControl>
                      <FormDescription>
                        Principal amount being claimed
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="lawyerFee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Lawyer Fee (PKR)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number"
                          placeholder="e.g., 500000" 
                          {...field} 
                          data-testid="input-lawyer-fee"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="lawyerId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assigned Lawyer</FormLabel>
                    <Select 
                      onValueChange={(value) => field.onChange(value === "__none__" ? "" : value)} 
                      value={field.value || "__none__"}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-lawyer">
                          <SelectValue placeholder="Select a lawyer" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="__none__">None</SelectItem>
                        {lawyers.map((lawyer) => (
                          <SelectItem key={lawyer.id} value={lawyer.id}>
                            {lawyer.name} - {lawyer.specialization}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex items-center justify-end gap-3">
            <Link href="/cases">
              <Button type="button" variant="outline" data-testid="button-cancel">
                Cancel
              </Button>
            </Link>
            <Button 
              type="submit" 
              disabled={createMutation.isPending || updateMutation.isPending}
              data-testid="button-submit-case"
            >
              {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {isEditing ? "Update Case" : "Create Case"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
