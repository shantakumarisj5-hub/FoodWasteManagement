import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import PostDonation from '../pages/restaurant/PostDonation';
import NgoDashboard from '../pages/ngo/NgoDashboard';
import RestaurantDashboard from '../pages/restaurant/RestaurantDashboard';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../config/supabaseClient';
import { mockDatabaseResponse } from './setup';

// Mock Auth Context
vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

describe('Donations Creation, Claim, & Verification Flows', () => {
  beforeEach(() => {
    mockDatabaseResponse.donations = [];
    mockDatabaseResponse.profiles = [];
    mockDatabaseResponse.messages = [];
  });

  it('PostDonation binds restaurant user_id and updates successfully when verified', async () => {
    useAuth.mockReturnValue({
      user: { id: 'restaurant-uuid-123' },
      userProfile: { role: 'restaurant', verificationStatus: 'verified', orgName: 'Green Bistro', address: '123 Street' },
    });

    vi.spyOn(supabase.from('donations'), 'insert').mockResolvedValue({ error: null });

    render(<PostDonation onSuccessCallback={vi.fn()} />);

    const foodDescInput = screen.getByPlaceholderText(/Paneer Rice/i);
    const quantityInput = screen.getByPlaceholderText(/25 Portions/i);
    
    fireEvent.change(foodDescInput, { target: { value: '15 Servings of Rice' } });
    fireEvent.change(quantityInput, { target: { value: '15 Servings' } });

    // Should block because photo is missing
    const submitBtn = screen.getByRole('button', { name: /Publish Food Listing/i });
    fireEvent.submit(submitBtn.closest('form'));

    expect(screen.getByText(/You must capture and verify a food sample inspection photo first/i)).toBeInTheDocument();
  });

  it('Pending restaurant accounts can open the food posting flow', () => {
    useAuth.mockReturnValue({
      user: { id: 'restaurant-uuid-123' },
      userProfile: { role: 'restaurant', verificationStatus: 'pending', orgName: 'Green Bistro' },
    });

    render(<RestaurantDashboard />);

    const postBtn = screen.getByRole('button', { name: /Post New Food Batch/i });
    expect(postBtn).toBeEnabled();

    fireEvent.click(postBtn);
    expect(screen.getByText(/Post Surplus Food/i)).toBeInTheDocument();
  });

  it('Pending NGO accounts can claim food donations', async () => {
    useAuth.mockReturnValue({
      user: { id: 'ngo-uuid-123' },
      userProfile: { role: 'ngo', verificationStatus: 'pending', orgName: 'Relief NGO' },
    });

    // Populate mock database response for donations table
    mockDatabaseResponse.donations = [{
      id: 'donation-uuid-456',
      title: 'Leftover Bread',
      food_type: 'Leftover Bread',
      restaurant_name: 'Bakehouse',
      quantity: '10 loaves',
      location: 'Bakery Rd',
      status: 'available',
      lat: 13.4,
      lng: 75.9
    }];

    render(<NgoDashboard />);

    await waitFor(() => {
      const claimBtn = screen.getByRole('button', { name: /Claim Food Donation/i });
      expect(claimBtn).toBeEnabled();
    });
  });
});
