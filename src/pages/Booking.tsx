import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, IndianRupee, User, Phone, Mail, MessageSquare, Loader2, CheckCircle, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Service {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  duration_minutes: number;
}

interface Package {
  id: string;
  name: string;
  description: string;
  price: number;
  services: string[];
  target_audience: string;
}

interface BookingForm {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  appointmentDate: string;
  appointmentTime: string;
  selectedServices: Service[];
  selectedPackage: Package | null;
  notes: string;
}

const Booking = () => {
  const location = useLocation();
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  const [services, setServices] = useState<Service[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [activeTab, setActiveTab] = useState("services");
  const [bookingStep, setBookingStep] = useState(1);
  const [whatsappStatus, setWhatsappStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

  const [bookingForm, setBookingForm] = useState<BookingForm>({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    appointmentDate: "",
    appointmentTime: "",
    selectedServices: [],
    selectedPackage: null,
    notes: "",
  });

  // Store the timeout ID for cleanup
  const whatsappTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    // Safe window check for SSR
    const isClient = typeof window !== 'undefined';
    if (isClient) {
      setIsMobile(window.innerWidth < 768);
    }

    fetchData();

    // Pre-select service or package from location state
    if (location.state?.selectedService) {
      setBookingForm(prev => ({
        ...prev,
        selectedServices: [location.state.selectedService]
      }));
    }

    if (location.state?.selectedPackage) {
      setBookingForm(prev => ({
        ...prev,
        selectedPackage: location.state.selectedPackage
      }));
    }

    // Cleanup function
    return () => {
      if (whatsappTimeoutRef.current) {
        clearTimeout(whatsappTimeoutRef.current);
      }
    };
  }, [location.state]);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const fetchData = async () => {
    if (!supabase) {
      toast({
        title: "Configuration Error",
        description: "Failed to initialize booking service. Please contact support.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const [servicesResult, packagesResult] = await Promise.all([
        supabase.from("services").select("*").order("category", { ascending: true }),
        supabase.from("packages").select("*").order("price", { ascending: false })
      ]);

      if (servicesResult.error) throw servicesResult.error;
      if (packagesResult.error) throw packagesResult.error;

      setServices(servicesResult.data || []);
      setPackages(packagesResult.data || []);
    } catch (error: unknown) {
      console.error("Error fetching data:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to load booking data. Please refresh the page.";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { id: "all", name: "All Services" },
    { id: "hair", name: "Hair Services" },
    { id: "beauty", name: "Beauty Services" },
    { id: "grooming", name: "Grooming Services" },
  ];

  const filteredServices = selectedCategory === "all"
    ? services
    : services.filter(service => service.category === selectedCategory);

  const toggleService = (service: Service) => {
    if (bookingForm.selectedPackage) {
      // Clear package if selecting individual services
      setBookingForm(prev => ({
        ...prev,
        selectedPackage: null,
        selectedServices: [service]
      }));
    } else {
      setBookingForm(prev => ({
        ...prev,
        selectedServices: prev.selectedServices.find(s => s.id === service.id)
          ? prev.selectedServices.filter(s => s.id !== service.id)
          : [...prev.selectedServices, service]
      }));
    }
  };

  const selectPackage = (pkg: Package) => {
    setBookingForm(prev => ({
      ...prev,
      selectedPackage: pkg,
      selectedServices: [] // Clear individual services
    }));
  };

  const calculateTotal = () => {
    if (bookingForm.selectedPackage) {
      return bookingForm.selectedPackage.price;
    }
    return bookingForm.selectedServices.reduce((total, service) => total + service.price, 0);
  };

  const calculateDuration = () => {
    if (bookingForm.selectedPackage) {
      return 180; // 3 hours for packages
    }
    return bookingForm.selectedServices.reduce((total, service) => total + service.duration_minutes, 0);
  };

  const generateTimeSlots = () => {
    const slots = [];
    const startHour = 8; // 8 AM
    const endHour = 22; // 10 PM

    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        slots.push(timeString);
      }
    }

    return slots;
  };

  const sendWhatsAppMessage = async (phone: string, message: string): Promise<boolean> => {
    try {
      setWhatsappStatus('sending');
      
      // Format phone number (remove all non-digit characters and ensure it starts with country code)
      let whatsappNumber = phone.replace(/\D/g, '');
      
      // If number starts with 0, remove it
      if (whatsappNumber.startsWith('0')) {
        whatsappNumber = whatsappNumber.substring(1);
      }
      
      // If number doesn't start with country code, add India's country code (91)
      if (!whatsappNumber.startsWith('91') && whatsappNumber.length === 10) {
        whatsappNumber = '91' + whatsappNumber;
      }
      
      const whatsappMessage = encodeURIComponent(message);
      const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;
      
      // Open WhatsApp in a new tab
      const newWindow = window.open(whatsappUrl, '_blank');
      
      // Check if the window was opened successfully
      if (newWindow) {
        setWhatsappStatus('success');
        // Reset status after 3 seconds
        setTimeout(() => setWhatsappStatus('idle'), 3000);
        return true;
      } else {
        throw new Error('Failed to open WhatsApp');
      }
    } catch (error) {
      console.error('Error sending WhatsApp message:', error);
      setWhatsappStatus('error');
      // Reset status after 3 seconds with cleanup
      if (whatsappTimeoutRef.current) {
        clearTimeout(whatsappTimeoutRef.current);
      }
      whatsappTimeoutRef.current = setTimeout(() => setWhatsappStatus('idle'), 3000);
      return false;
    }
  };

  const sendEmailNotification = async (to: string, subject: string, html: string) => {
    try {
      // Using EmailJS or similar service would go here
      // For now, we'll just log it
      console.log('Email would be sent to:', to);
      console.log('Subject:', subject);
      console.log('HTML Content:', html);

      // In a real implementation, you would use a service like EmailJS, SendGrid, etc.
      // Example with EmailJS:
      // await emailjs.send(
      //   'your_service_id',
      //   'your_template_id',
      //   { to, subject, html },
      //   'your_user_id'
      // );

      return true;
    } catch (error) {
      console.error('Error sending email:', error);
      return false;
    }
  };

  const validateForm = () => {
    // Validate name
    if (!bookingForm.customerName.trim()) {
      toast({
        title: "Name Required",
        description: "Please enter your full name.",
        variant: "destructive",
      });
      return false;
    }

    // Validate phone
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(bookingForm.customerPhone.trim())) {
      toast({
        title: "Valid Phone Required",
        description: "Please enter a valid 10-digit phone number.",
        variant: "destructive",
      });
      return false;
    }

    // Validate email if provided
    if (bookingForm.customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(bookingForm.customerEmail)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address.",
        variant: "destructive",
      });
      return false;
    }

    // Validate date
    if (!bookingForm.appointmentDate) {
      toast({
        title: "Date Required",
        description: "Please select an appointment date.",
        variant: "destructive",
      });
      return false;
    }

    // Check if date is not in the past
    const selectedDate = new Date(bookingForm.appointmentDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      toast({
        title: "Invalid Date",
        description: "Please select a future date for your appointment.",
        variant: "destructive",
      });
      return false;
    }

    // Validate time
    if (!bookingForm.appointmentTime) {
      toast({
        title: "Time Required",
        description: "Please select an appointment time.",
        variant: "destructive",
      });
      return false;
    }

    if (!bookingForm.selectedPackage && bookingForm.selectedServices.length === 0) {
      toast({
        title: "No Services Selected",
        description: "Please select at least one service or package.",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const handleNextStep = () => {
    if (bookingStep === 1) {
      if (!bookingForm.selectedPackage && bookingForm.selectedServices.length === 0) {
        toast({
          title: "No Services Selected",
          description: "Please select at least one service or package.",
          variant: "destructive",
        });
        return;
      }
      setBookingStep(2);
      // Scroll to top of form
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (bookingStep === 2) {
      if (validateForm()) {
        setBookingStep(3);
        // Scroll to top of form
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handlePreviousStep = () => {
    setBookingStep(prev => Math.max(1, prev - 1));
    // Scroll to top of form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);

    try {
      const bookingData = {
        customer_name: bookingForm.customerName,
        customer_phone: bookingForm.customerPhone,
        customer_email: bookingForm.customerEmail,
        appointment_date: bookingForm.appointmentDate,
        appointment_time: bookingForm.appointmentTime,
        service_ids: bookingForm.selectedServices.map(s => s.id),
        package_id: bookingForm.selectedPackage?.id || null,
        total_amount: calculateTotal(),
        payment_status: "pending",
        status: "confirmed",
      };

      const { error } = await supabase
        .from("bookings")
        .insert([bookingData]);

      if (error) throw error;

      // Prepare notification details
      const serviceNames = bookingForm.selectedPackage
        ? bookingForm.selectedPackage.name
        : bookingForm.selectedServices.map(s => s.name).join(', ');

      const message = `New Booking Confirmed!%0A%0A` +
        `Name: ${bookingForm.customerName}%0A` +
        `Phone: ${bookingForm.customerPhone}%0A` +
        `Date: ${bookingForm.appointmentDate}%0A` +
        `Time: ${bookingForm.appointmentTime}%0A` +
        `Services: ${serviceNames}%0A` +
        `Total: ₹${calculateTotal()}`;

      // Send WhatsApp notification
      await sendWhatsAppMessage(bookingForm.customerPhone, message);

      // Send email notification if email is provided
      if (bookingForm.customerEmail) {
        const emailHtml = `
          <h2>Booking Confirmation</h2>
          <p>Hello ${bookingForm.customerName},</p>
          <p>Your appointment has been booked successfully. Here are the details:</p>
          <ul>
            <li><strong>Date:</strong> ${bookingForm.appointmentDate}</li>
            <li><strong>Time:</strong> ${bookingForm.appointmentTime}</li>
            <li><strong>Services:</strong> ${serviceNames}</li>
            <li><strong>Total Amount:</strong> ₹${calculateTotal()}</li>
          </ul>
          <p>We look forward to serving you!</p>
          <p>Best regards,<br>He & She Hairfix Unisex Salon</p>
        `;

        await sendEmailNotification(
          bookingForm.customerEmail,
          'Your Appointment Confirmation - He & She Hairfix',
          emailHtml
        );
      }

      toast({
        title: "Booking Confirmed!",
        description: "Your appointment has been booked successfully. We've sent a confirmation to your WhatsApp and email.",
      });

      // Reset form
      setBookingForm({
        customerName: "",
        customerPhone: "",
        customerEmail: "",
        appointmentDate: "",
        appointmentTime: "",
        selectedServices: [],
        selectedPackage: null,
        notes: "",
      });

      // Simulate Razorpay payment (for demo)
      setTimeout(() => {
        toast({
          title: "Payment Initiated",
          description: "Redirecting to Razorpay payment gateway... (Demo Mode)",
        });
      }, 2000);

    } catch (error) {
      console.error("Error creating booking:", error);
      toast({
        title: "Booking Failed",
        description: "There was an error creating your booking. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Loading booking form...</div>
      </div>
    );
  }

  // Format date for display
  const formatAppointmentDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return format(date, 'EEEE, MMMM d, yyyy');
    } catch (error) {
      return dateString;
    }
  };

  // Progress steps
  const steps = [
    { id: 1, name: 'Services' },
    { id: 2, name: 'Details' },
    { id: 3, name: 'Confirm' }
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Progress Steps */}
        <nav aria-label="Progress" className="mb-12">
          <ol className="flex items-center">
            {steps.map((step, stepIdx) => (
              <li key={step.name} className={`flex-1 relative ${stepIdx !== steps.length - 1 ? 'pr-4 sm:pr-8' : ''}`}>
                <div className="flex flex-col items-center">
                  <div 
                    className={`flex items-center justify-center w-10 h-10 rounded-full ${
                      bookingStep > step.id 
                        ? 'bg-green-500 text-white' 
                        : bookingStep === step.id 
                          ? 'bg-blue-500 text-white border-2 border-blue-500' 
                          : 'bg-white border-2 border-gray-300 text-gray-500'
                    }`}
                  >
                    {bookingStep > step.id ? (
                      <CheckCircle className="w-6 h-6" />
                    ) : (
                      <span className="font-medium">{step.id}</span>
                    )}
                  </div>
                  <span className={`mt-2 text-sm font-medium ${
                    bookingStep >= step.id ? 'text-gray-900' : 'text-gray-500'
                  }`}>
                    {step.name}
                  </span>
                </div>
                {stepIdx !== steps.length - 1 && (
                  <div 
                    className={`absolute top-5 right-0 h-0.5 w-full ${
                      bookingStep > step.id ? 'bg-green-500' : 'bg-gray-200'
                    }`}
                    style={{
                      transform: 'translateY(-50%)',
                      left: 'calc(50% + 1rem)'
                    }}
                  />
                )}
              </li>
            ))}
          </ol>
        </nav>

        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
            {bookingStep === 1 ? 'Select Services' : bookingStep === 2 ? 'Your Information' : 'Confirm Booking'}
          </h1>
          <p className="text-lg text-gray-500">
            {bookingStep === 1 
              ? 'Choose from our services and packages' 
              : bookingStep === 2 
                ? 'Enter your details to book an appointment'
                : 'Review your appointment details'}
          </p>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} className="space-y-8">
          {bookingStep === 1 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
            >
              <Tabs
                defaultValue="services"
                value={activeTab}
                onValueChange={setActiveTab}
                className="w-full"
              >
                <TabsList className="grid w-full grid-cols-2 max-w-md mx-auto mb-6">
                  <TabsTrigger value="services">Services</TabsTrigger>
                  <TabsTrigger value="packages">Packages</TabsTrigger>
                </TabsList>

                <TabsContent value="services">
                  <Card>
                    <CardHeader>
                      <CardTitle>Individual Services</CardTitle>
                      <CardDescription>Select individual services to customize your experience</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {/* Category Filter */}
                      <div className="flex flex-wrap gap-2 mb-4">
                        {categories.map((category) => (
                          <Button
                            key={category.id}
                            variant={selectedCategory === category.id ? "default" : "outline"}
                            size="sm"
                            onClick={() => setSelectedCategory(category.id)}
                            className="mb-2"
                          >
                            {category.name}
                          </Button>
                        ))}
                      </div>

                      {/* Services Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {filteredServices.map((service) => (
                          <div
                            key={service.id}
                            onClick={() => toggleService(service)}
                            className={`p-3 border rounded-lg cursor-pointer transition-all ${
                              bookingForm.selectedServices.find(s => s.id === service.id)
                                ? "border-primary bg-primary/5"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            <div className="flex justify-between items-start mb-1">
                              <h4 className="font-medium text-sm">{service.name}</h4>
                              <div className="flex items-center text-xs font-semibold">
                                <IndianRupee className="h-3 w-3" />
                                {service.price}
                              </div>
                            </div>
                            <p className="text-xs text-muted-foreground mb-2">{service.description}</p>
                            <div className="flex justify-between items-center">
                              <Badge variant="outline" className="text-xs">
                                {service.category}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {service.duration_minutes} min
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                       
                    </CardContent>
                  </Card>
                </TabsContent>
                
                <TabsContent value="packages">
                  <Card>
                    <CardHeader>
                      <CardTitle>Packages</CardTitle>
                      <CardDescription>Choose from our curated packages</CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {packages.map((pkg) => (
                        <div
                          key={pkg.id}
                          onClick={() => selectPackage(pkg)}
                          className={`p-4 border rounded-lg cursor-pointer transition-all ${
                            bookingForm.selectedPackage?.id === pkg.id
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-blue-300"
                          }`}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-semibold">{pkg.name}</h4>
                            <div className="flex items-center text-sm font-bold">
                              <IndianRupee className="h-4 w-4" />
                              {pkg.price.toLocaleString()}
                            </div>
                          </div>
                          <p className="text-sm text-gray-500 mb-2">{pkg.description}</p>
                          <Badge variant="outline" className="text-xs capitalize bg-gray-100">
                            {pkg.target_audience}
                          </Badge>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>

              {/* Navigation Buttons */}
              <div className="flex justify-between mt-8">
                <div />
                <Button
                  type="button"
                  onClick={handleNextStep}
                  className="px-8"
                  disabled={!bookingForm.selectedPackage && bookingForm.selectedServices.length === 0}
                >
                  Next
                </Button>
              </div>
            </motion.div>


          
          )}


          {bookingStep === 2 && (
            <div className="space-y-6">
              {/* Booking Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Booking Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {bookingForm.selectedPackage && (
                    <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg">
                      <h4 className="font-semibold text-sm">{bookingForm.selectedPackage.name}</h4>
                      <p className="text-xs text-muted-foreground">{bookingForm.selectedPackage.description}</p>
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-xs">Package Price</span>
                        <div className="flex items-center text-sm font-bold">
                          <IndianRupee className="h-3 w-3" />
                          {bookingForm.selectedPackage.price.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  )}

                  {bookingForm.selectedServices.map((service) => (
                    <div key={service.id} className="flex justify-between items-center py-2 border-b border-border last:border-0">
                      <div>
                        <p className="font-medium text-sm">{service.name}</p>
                        <p className="text-xs text-muted-foreground">{service.duration_minutes} min</p>
                      </div>
                      <div className="flex items-center text-sm font-semibold">
                        <IndianRupee className="h-3 w-3" />
                        {service.price}
                      </div>
                    </div>
                  ))}

                  {(bookingForm.selectedPackage || bookingForm.selectedServices.length > 0) && (
                    <div className="pt-3 border-t border-border space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="flex items-center">
                          <Clock className="h-4 w-4 mr-1" />
                          Duration
                        </span>
                        <span>{calculateDuration()} minutes</span>
                      </div>
                      <div className="flex justify-between items-center font-bold">
                        <span className="flex items-center">
                          <IndianRupee className="h-4 w-4 mr-1" />
                          Total
                        </span>
                        <span>₹{calculateTotal().toLocaleString()}</span>
                      </div>
                    </div>
                  )},
                
                </CardContent>
              </Card>
            </div>
            
                )}
            </form>
                 <Card>
              <CardHeader>
                <CardTitle>Your Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="customerName" className="flex items-center">
                      <User className="h-4 w-4 mr-1" />
                      Full Name *
                    </Label>
                    <Input
                      id="customerName"
                      value={bookingForm.customerName}
                      onChange={(e) => setBookingForm(prev => ({
                        ...prev,
                        customerName: e.target.value
                      }))}
                    
                    />
                    
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="customerPhone" className="flex items-center">
                      <Phone className="h-4 w-4 mr-1" />
                      Phone Number *
                    </Label>
                    <Input
                      id="customerPhone"
                      type="tel"
                      value={bookingForm.customerPhone}
                      onChange={(e) => setBookingForm(prev => ({
                        ...prev,
                        customerPhone: e.target.value
                      }))}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customerEmail" className="flex items-center">
                      <Mail className="h-4 w-4 mr-1" />
                      Email (optional)
                    </Label>
                    <Input
                      id="customerEmail"
                      type="email"
                      value={bookingForm.customerEmail}
                      onChange={(e) => setBookingForm(prev => ({
                        ...prev,
                        customerEmail: e.target.value
                      }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="appointmentDate" className="flex items-center">
                      <Calendar className="h-4 w-4 mr-1" />
                      Appointment Date *
                    </Label>
                    <Input
                      id="appointmentDate"
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      value={bookingForm.appointmentDate}
                      onChange={(e) => setBookingForm(prev => ({
                        ...prev,
                        appointmentDate: e.target.value
                      }))}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="appointmentTime" className="flex items-center">
                      <Clock className="h-4 w-4 mr-1" />
                      Appointment Time *
                    </Label>
                    <select
                      id="appointmentTime"
                      value={bookingForm.appointmentTime}
                      onChange={(e) => setBookingForm(prev => ({
                        ...prev,
                        appointmentTime: e.target.value
                      }))}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      required
                    >
                      <option value="">Select time</option>
                      {generateTimeSlots().map((time) => (
                        <option key={time} value={time}>
                          {time}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes" className="flex items-center">
                      <MessageSquare className="h-4 w-4 mr-1" />
                      Special Requests (optional)
                    </Label>
                    <Textarea
                      id="notes"
                      value={bookingForm.notes}
                      onChange={(e) => setBookingForm(prev => ({
                        ...prev,
                        notes: e.target.value
                      }))}
                      placeholder="Any special requests or notes for your appointment..."
                      rows={3}
                    />
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full" 
                    size="lg"
                    disabled={submitting}
                  >
                    {submitting ? "Processing..." : `Book & Pay ₹${calculateTotal().toLocaleString()}`}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
  )};

export default Booking;

