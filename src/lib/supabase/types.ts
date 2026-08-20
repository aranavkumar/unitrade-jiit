export type ListingCategory = "books" | "stationery" | "hostel_essentials";
export type ListingStatus = "available" | "reserved" | "sold" | "paused" | "removed";
export type PriceType = "negotiable" | "fixed";
export type TradeStatus = "pending" | "accepted" | "declined" | "cancelled" | "completed";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  enrollment_number: string;
  phone_number: string;
  personal_email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  onboarding_complete: boolean;
  is_suspended: boolean;
  created_at: string;
  updated_at: string;
}

export interface PublicProfile {
  id: string;
  display_name: string | null;
  full_name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface ListingImage {
  id: string;
  listing_id: string;
  storage_path: string;
  position: number;
}

export interface Listing {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  category: ListingCategory;
  price: number;
  price_type: PriceType;
  condition_rating: number;
  is_functional: boolean;
  has_visible_defects: boolean;
  accessories_included: boolean;
  immediately_usable: boolean;
  status: ListingStatus;
  view_count: number;
  created_at: string;
  updated_at: string;
  listing_images?: ListingImage[];
  seller?: PublicProfile;
}

export interface TradeRequest {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  offered_price: number | null;
  opening_message: string | null;
  status: TradeStatus;
  buyer_confirmed_completion: boolean;
  seller_confirmed_completion: boolean;
  created_at: string;
  updated_at: string;
  listing?: Listing;
  buyer?: PublicProfile;
  seller?: PublicProfile;
}

export interface Conversation {
  id: string;
  listing_id: string;
  trade_request_id: string | null;
  buyer_id: string;
  seller_id: string;
  created_at: string;
  listing?: Listing;
  buyer?: PublicProfile;
  seller?: PublicProfile;
  last_message?: Message;
  unread_count?: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
}
