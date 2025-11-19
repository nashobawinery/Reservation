import type { Reservation, Experience, Location } from "@shared/schema";
import sgMail from "@sendgrid/mail";

interface EmailReservationData {
  reservation: Reservation;
  experience?: Experience;
  location?: Location;
  guestName: string;
  guestEmail: string;
}

export function generateReservationConfirmationEmail(data: EmailReservationData): { subject: string; html: string; text: string } {
  const { reservation, experience, location, guestName } = data;
  
  const isTableReservation = !!reservation.tableId;
  const experienceName = experience?.name || 'Reservation';
  const locationName = location?.name || '';
  
  const subject = `Reservation Confirmation - ${experienceName} at Nashoba Valley Winery`;
  
  const text = `
Reservation Confirmation

Dear ${guestName},

Thank you for your reservation at Nashoba Valley Winery!

Reservation Details:
${isTableReservation ? 'Table Reservation' : 'Experience'}
${experienceName}
${locationName ? `Location: ${locationName}` : ''}
Date: ${new Date(reservation.reservationDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
Time: ${reservation.reservationTime || 'TBD'}
${isTableReservation ? `Party Size: ${reservation.partySize} ${reservation.partySize === 1 ? 'guest' : 'guests'}` : `Tickets: ${reservation.ticketQuantity}`}

${reservation.specialRequests ? `Special Requests: ${reservation.specialRequests}` : ''}

Confirmation Number: ${reservation.id}
Status: ${reservation.status}

We look forward to welcoming you!

If you need to modify or cancel your reservation, please contact us.

Best regards,
Nashoba Valley Winery Team
  `.trim();

  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .header { background-color: #5C2535; color: #F5F5F0; padding: 20px; text-align: center; }
    .content { padding: 30px 20px; max-width: 600px; margin: 0 auto; }
    .reservation-box { 
      background-color: #F5F5F0; 
      border-left: 4px solid #C9A961; 
      padding: 20px; 
      margin: 20px 0;
    }
    .detail-row {
      margin: 12px 0;
      padding: 4px 0;
    }
    .label {
      font-weight: bold;
      color: #5C2535;
      display: inline-block;
      min-width: 140px;
    }
    .confirmation-number {
      background-color: #5C2535;
      color: #F5F5F0;
      padding: 12px 20px;
      font-size: 16px;
      font-weight: bold;
      text-align: center;
      margin: 20px 0;
      font-family: monospace;
      letter-spacing: 1px;
    }
    .footer { 
      text-align: center; 
      color: #666; 
      font-size: 12px; 
      margin-top: 30px; 
      padding-top: 20px; 
      border-top: 1px solid #eee;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>Reservation Confirmed</h1>
    <p>Nashoba Valley Winery</p>
  </div>
  <div class="content">
    <p>Dear ${guestName},</p>
    
    <p>Thank you for your reservation at Nashoba Valley Winery! We're excited to welcome you.</p>
    
    <div class="reservation-box">
      <h2 style="margin-top: 0; color: #5C2535;">${experienceName}</h2>
      
      <div class="detail-row">
        <span class="label">Type:</span>
        <span>${isTableReservation ? 'Table Reservation' : 'Ticketed Experience'}</span>
      </div>
      
      ${locationName ? `
      <div class="detail-row">
        <span class="label">Location:</span>
        <span>${locationName}</span>
      </div>
      ` : ''}
      
      <div class="detail-row">
        <span class="label">Date:</span>
        <span>${new Date(reservation.reservationDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
      </div>
      
      <div class="detail-row">
        <span class="label">Time:</span>
        <span>${reservation.reservationTime || 'TBD'}</span>
      </div>
      
      ${isTableReservation ? `
      <div class="detail-row">
        <span class="label">Party Size:</span>
        <span>${reservation.partySize} ${reservation.partySize === 1 ? 'guest' : 'guests'}</span>
      </div>
      ` : `
      <div class="detail-row">
        <span class="label">Tickets:</span>
        <span>${reservation.ticketQuantity}</span>
      </div>
      `}
      
      ${reservation.specialRequests ? `
      <div class="detail-row">
        <span class="label">Special Requests:</span>
        <span>${reservation.specialRequests}</span>
      </div>
      ` : ''}
    </div>
    
    <div class="confirmation-number">
      Confirmation #: ${reservation.id}
    </div>
    
    <p style="text-align: center; color: #666;">
      If you need to modify or cancel your reservation, please contact us.
    </p>
    
    <div class="footer">
      <p>© ${new Date().getFullYear()} Nashoba Valley Winery. All rights reserved.</p>
      <p>This is an automated confirmation email.</p>
    </div>
  </div>
</body>
</html>
  `.trim();

  return { subject, html, text };
}

export function generateReservationCancellationEmail(data: EmailReservationData): { subject: string; html: string; text: string } {
  const { reservation, experience, location, guestName } = data;
  
  const isTableReservation = !!reservation.tableId;
  const experienceName = experience?.name || 'Reservation';
  const locationName = location?.name || '';
  
  const subject = `Reservation Cancelled - ${experienceName} at Nashoba Valley Winery`;
  
  const text = `
Reservation Cancellation

Dear ${guestName},

Your reservation at Nashoba Valley Winery has been cancelled.

Cancelled Reservation Details:
${experienceName}
${locationName ? `Location: ${locationName}` : ''}
Date: ${new Date(reservation.reservationDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
Time: ${reservation.reservationTime || 'TBD'}
${isTableReservation ? `Party Size: ${reservation.partySize} ${reservation.partySize === 1 ? 'guest' : 'guests'}` : `Tickets: ${reservation.ticketQuantity}`}

Confirmation Number: ${reservation.id}

We hope to see you again soon!

Best regards,
Nashoba Valley Winery Team
  `.trim();

  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .header { background-color: #5C2535; color: #F5F5F0; padding: 20px; text-align: center; }
    .content { padding: 30px 20px; max-width: 600px; margin: 0 auto; }
    .cancellation-box { 
      background-color: #FEF3C7; 
      border-left: 4px solid #F59E0B; 
      padding: 20px; 
      margin: 20px 0;
    }
    .detail-row {
      margin: 12px 0;
      padding: 4px 0;
    }
    .label {
      font-weight: bold;
      color: #5C2535;
      display: inline-block;
      min-width: 140px;
    }
    .footer { 
      text-align: center; 
      color: #666; 
      font-size: 12px; 
      margin-top: 30px; 
      padding-top: 20px; 
      border-top: 1px solid #eee;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>Reservation Cancelled</h1>
    <p>Nashoba Valley Winery</p>
  </div>
  <div class="content">
    <p>Dear ${guestName},</p>
    
    <p>This confirms that your reservation at Nashoba Valley Winery has been cancelled.</p>
    
    <div class="cancellation-box">
      <h2 style="margin-top: 0; color: #5C2535;">${experienceName}</h2>
      
      ${locationName ? `
      <div class="detail-row">
        <span class="label">Location:</span>
        <span>${locationName}</span>
      </div>
      ` : ''}
      
      <div class="detail-row">
        <span class="label">Date:</span>
        <span>${new Date(reservation.reservationDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
      </div>
      
      <div class="detail-row">
        <span class="label">Time:</span>
        <span>${reservation.reservationTime || 'TBD'}</span>
      </div>
      
      ${isTableReservation ? `
      <div class="detail-row">
        <span class="label">Party Size:</span>
        <span>${reservation.partySize} ${reservation.partySize === 1 ? 'guest' : 'guests'}</span>
      </div>
      ` : `
      <div class="detail-row">
        <span class="label">Tickets:</span>
        <span>${reservation.ticketQuantity}</span>
      </div>
      `}
      
      <div class="detail-row">
        <span class="label">Confirmation #:</span>
        <span>${reservation.id}</span>
      </div>
    </div>
    
    <p style="text-align: center;">
      We hope to welcome you again soon at Nashoba Valley Winery!
    </p>
    
    <div class="footer">
      <p>© ${new Date().getFullYear()} Nashoba Valley Winery. All rights reserved.</p>
      <p>This is an automated cancellation confirmation.</p>
    </div>
  </div>
</body>
</html>
  `.trim();

  return { subject, html, text };
}

// Initialize SendGrid
const apiKey = process.env.SENDGRID_API_KEY;
if (!apiKey) {
  console.error("SENDGRID_API_KEY environment variable is not set");
} else {
  sgMail.setApiKey(apiKey);
}

// Email sending function using SendGrid
export async function sendEmail(to: string, subject: string, html: string, text: string): Promise<void> {
  const from = process.env.SENDGRID_FROM_EMAIL || 'reservations@nashobawinery.com';
  
  console.log(`Attempting to send email to ${to} via SendGrid`);
  
  try {
    const msg = {
      to,
      from,
      subject,
      text,
      html,
    };

    await sgMail.send(msg);
    console.log(`Email sent successfully to ${to} via SendGrid`);
  } catch (error) {
    console.error("SendGrid error:", error);
    if (error && typeof error === 'object' && 'response' in error) {
      const sgError = error as any;
      console.error("SendGrid error details:", sgError.response?.body);
    }
    throw new Error(`Failed to send email: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
