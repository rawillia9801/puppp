import {
  Baby,
  Bell,
  BookOpen,
  CalendarDays,
  Camera,
  Car,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  Heart,
  Home,
  Mail,
  MessageCircle,
  PawPrint,
  ShieldCheck,
  Sparkles,
  UserRound
} from "lucide-react";

export const brand = {
  name: "Southwest Virginia Chihuahua",
  portal: "My Puppy Portal",
  tagline: "Tiny hearts. Lifelong love. ♡"
};

export const images = {
  overviewHero: "/portal-assets/crops/overview-hero.png",
  hero: "/portal-assets/crops/hero-puppy-photo.png",
  puppy: "/portal-assets/crops/luna-avatar.png",
  puppy2: "/portal-assets/crops/pupdate-sun.png",
  puppy3: "/portal-assets/crops/pupdate-adventure.png",
  family: "/portal-assets/crops/sarah-avatar.png",
  travel: "https://images.unsplash.com/photo-1529472119196-cb724127a98e?auto=format&fit=crop&w=900&q=85",
  docs: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=900&q=85"
};

export const sampleUser = {
  firstName: "Sarah",
  lastName: "Johnson",
  displayName: "Sarah Johnson",
  greetingName: "Sarah",
  email: "sarah.johnson@email.com",
  phone: "(540) 555-1234",
  mailingAddress: "123 Puppy Lane",
  city: "Abingdon",
  state: "VA",
  postalCode: "24210",
  profilePhotoUrl: images.family,
  role: "Portal Family",
  status: "Active",
  memberSince: "May 12, 2025",
  householdSize: 3,
  childrenInHome: "Yes (2)",
  otherPets: "One Dog (Golden Retriever)",
  fencedYard: "Yes",
  preferredContactMethod: "Email",
  preferredPuppyUpdates: "Weekly",
  adoptionPreferences: "Small Breed • Family Companion"
};

export const samplePuppy = {
  name: "Luna Belle",
  breed: "Long Coat Fawn & White Chihuahua",
  shortBreed: "Long Coat Fawn & White",
  sex: "Female",
  coatType: "Long Coat",
  color: "Fawn & White",
  birthDate: "Apr 10, 2025",
  age: "12 Weeks Old",
  weight: "2.2 lbs",
  estimatedAdultSize: "Toy (4-6 lbs)",
  currentStage: "Growing & Thriving",
  healthStatus: "Excellent",
  microchipStatus: "Registered",
  personality: ["Playful", "Cuddly", "Curious", "Confident"],
  favoriteActivity: "Tug & Cuddle Time",
  feeding: "3 Small Meals Daily",
  sleep: "18 - 20 hrs / day",
  goHomeWindow: "Jun 12 - 18, 2025"
};

export const navItems = [
  { label: "Overview", href: "/portal", key: "overview", icon: Home },
  { label: "Application", href: "/portal/application", key: "application", icon: ClipboardList },
  { label: "My Puppy", href: "/portal/my-puppy", key: "my-puppy", icon: PawPrint },
  { label: "Pupdates", href: "/portal/pupdates", key: "pupdates", icon: Camera, badge: 3 },
  { label: "Documents", href: "/portal/documents", key: "documents", icon: FileText },
  { label: "Payments", href: "/portal/payments", key: "payments", icon: CreditCard },
  { label: "Messages", href: "/portal/messages", key: "messages", icon: MessageCircle, badge: 2 },
  { label: "Transportation", href: "/portal/transportation", key: "transportation", icon: Car },
  { label: "Resources", href: "/portal/resources", key: "resources", icon: BookOpen }
];

export const summaryCards = [
  { label: "Application", value: "Under Review", subvalue: "References are next", icon: ClipboardList, status: "In Review" },
  { label: "Puppy Stage", value: "Growing", subvalue: "Healthy and playful", icon: PawPrint, status: "Growing & Thriving" },
  { label: "Documents", value: "2 Ready", subvalue: "Bill of Sale pending", icon: FileText, status: "Ready to Sign" },
  { label: "Next Payment", value: "$600", subvalue: "Due Jun 1", icon: CreditCard, status: "Due Soon" }
];

export const milestones = [
  ["Reservation Confirmed", "Mar 22", "complete"],
  ["Born", "Apr 10", "complete"],
  ["Eyes Opened", "May 5", "complete"],
  ["First Vet Check", "May 22", "complete"],
  ["First Vaccination", "May 24", "complete"],
  ["Socialization In Progress", "May 25", "current"],
  ["Growing & Thriving", "Current", "current"],
  ["Go Home Day", "Jun 12-18", "upcoming"]
] as const;

export const documents = [
  ["Puppy Sales Agreement", "Signed", "Apr 28, 2025", "View | Download"],
  ["Health Guarantee", "Signed", "Apr 28, 2025", "View | Download"],
  ["Deposit Agreement", "Signed", "Apr 20, 2025", "View | Download"],
  ["Bill of Sale", "Ready to Sign", "Available Now", "Sign Now"],
  ["Vet Records (Final)", "Pending Upload", "Expected soon", "Upload"],
  ["Microchip Registration", "In Review", "Processing", "Track"]
] as const;

export const payments = [
  ["Deposit / Initial Payment", "Apr 28, 2025", "$600.00", "Paid", "View Receipt"],
  ["Installment 1", "May 15, 2025", "$600.00", "Paid", "View Receipt"],
  ["Installment 2", "Jun 1, 2025", "$600.00", "Due Soon", "Pay Now"],
  ["Late Fee / Adjustment", "-", "$0.00", "None", "-"]
] as const;

export const pupdates = [
  {
    badge: "New Photo",
    title: "Playtime Fun!",
    body: "Luna Belle loves her morning zoomies! She is getting so fast and confident. Her favorite toy today is this pink ball - she carries it everywhere!",
    note: "We are working on name recall and gentle play. She is so smart and eager to learn!",
    date: "May 24, 2025 • 9:15 AM",
    reactions: 24,
    comments: 5,
    image: images.puppy
  },
  {
    badge: "Nap Time",
    title: "Sweet Dreams",
    body: "After playtime, it is nap time! A well-rested pup is a happy pup. Luna Belle is such a cozy, tiny little dreamer.",
    note: "Naps help puppies process their day and support healthy brain development.",
    date: "May 23, 2025 • 2:40 PM",
    reactions: 19,
    comments: 3,
    image: images.puppy2
  },
  {
    badge: "Milestone",
    title: "First Toy Explored!",
    body: "Today Luna Belle confidently explored her first soft plush toy! She carried it, chewed gently, and even did a happy little pounce.",
    note: "Great start with natural curiosity and gentle mouth. She is doing beautifully!",
    date: "May 22, 2025 • 11:05 AM",
    reactions: 27,
    comments: 7,
    image: images.puppy3
  },
  {
    badge: "Outdoor Time",
    title: "Outdoor Socialization",
    body: "Luna Belle enjoyed gentle outdoor time in the yard today! New sights, smells, and sounds help build confidence.",
    note: "She is curious and brave! We keep sessions short and positive - she is doing great.",
    date: "May 21, 2025 • 6:05 PM",
    reactions: 22,
    comments: 4,
    image: images.travel
  },
  {
    badge: "Health Update",
    title: "Vet Check & Weight Update",
    body: "Great vet check today! Luna Belle is healthy, alert, and right on track. Weight: 1.78 lbs. Heart: strong. All clear.",
    note: "Wonderful exam and perfect weight gain. Keep up the love!",
    date: "May 20, 2025 • 10:30 AM",
    reactions: 31,
    comments: 6,
    image: images.docs
  }
];

export const conversations = [
  ["SWC", "Southwest Virginia Chihuahua", "Luna Belle's Health Certificate", "Hi Sarah! Luna Belle's health certificate...", "9:24 AM", "2"],
  ["TT", "Transportation Team", "Pickup Window Options", "Here are the available windows for...", "May 27", "1"],
  ["HR", "Health Records", "Vaccination Update", "Luna Belle received her second round...", "May 26", ""],
  ["SJ", "Sarah", "Question About Feeding Schedule", "Thank you! One more question...", "May 25", ""],
  ["PC", "Puppy Care Team", "Go-Home Day Details", "We're so excited for Luna Belle to...", "May 24", "1"]
] as const;

export const resources = [
  ["Puppy Care Guide", "Getting Started", "Everything you need to know before Luna Belle comes home.", "8 min read", true],
  ["Feeding Schedule", "Feeding", "Meal timing, food transition, and appetite expectations.", "4 min read", true],
  ["Crate & Sleep Tips", "Training", "Comfortable sleep routines for tiny companions.", "5 min read", false],
  ["First Week at Home", "Getting Started", "Prepare your home, schedule, and family.", "7 min read", false],
  ["Vaccination Timeline", "Health", "What to expect from puppy wellness visits.", "3 min read", false],
  ["Travel Day Prep", "Travel", "A calm go-home day plan for everyone.", "6 min read", true],
  ["Chihuahua Temperament", "FAQ", "Breed personality traits and fun facts.", "4 min read", false]
] as const;

export const portalIcons = { Heart, Sparkles, ShieldCheck, Bell, Mail, CalendarDays, CheckCircle2, Baby, UserRound };
