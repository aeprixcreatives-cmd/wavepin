# PasaHero Driver & Conductor Mobile App User Guide

The **PasaHero Mobile App** is designed for high-speed, tactile operation by drivers and conductors in active transit vehicles. It manages trip lifecycles, passenger counting, and fare ticket logging even in zero-connectivity offline environments.

---

## 1. Logging In & Starting a Shift

1. Open the **PasaHero** app on the mobile device.
2. Enter your Conductor **Username/Email** and **Password**.
3. Select your assigned **Vehicle** (e.g., `Modern PUV - ABC 1234`).
4. Select the active **Route** (e.g., `Route 5: Fairview to Cubao via Commonwealth`).
5. Enter the vehicle's starting **Odometer Reading**.
6. Tap **Start Trip**.

---

## 2. The Passenger Counter Screen

The primary workspace is designed for fast thumb access with high vibration tolerance:

```
┌───────────────────────────────────────┐
│ Trip: Route 5        [● Online Sync] │
│ Vehicle: ABC-1234    On-Board: 14/24  │
├───────────────────────────────────────┤
│                                       │
│          ┌─────────────────┐          │
│          │                 │          │
│          │   [ + BOARD ]   │          │
│          │   (Tap on Entry)│          │
│          │                 │          │
│          └─────────────────┘          │
│                                       │
│          ┌─────────────────┐          │
│          │                 │          │
│          │   [ - ALIGHT ]  │          │
│          │   (Tap on Exit) │          │
│          │                 │          │
│          └─────────────────┘          │
│                                       │
├───────────────────────────────────────┤
│ [🎫 Collect Fare]    [🏁 End Trip]    │
└───────────────────────────────────────┘
```

### 2.1 Counting Boarding & Alighting
- **When passengers enter:** Tap the large green **[ + BOARD ]** button once per boarding passenger.
  - *Tip:* Double-tap quickly if two passengers enter together.
  - Haptic vibration confirms every tap without needing to stare at the screen.
- **When passengers exit:** Tap the orange **[ - ALIGHT ]** button.
- The **On-Board** indicator updates instantly and changes color when reaching licensed capacity.

---

## 3. Recording Fare Collections

1. Tap **[ 🎫 Collect Fare ]**.
2. Select Passenger Ticket Category:
   - **Regular:** Standard mandated tariff.
   - **Student / Senior / PWD:** Applies legal 20% discount.
3. Select Payment Type:
   - **Cash:** Tap amount received (exact fare or input bill).
   - **Digital QR (GCash/Maya):** Passenger scans the vehicle's dashboard QR standee.
4. Tap **Confirm Ticket**.

---

## 4. Offline Mode & Background Synchronization

- The app works **100% offline**.
- If vehicle enters an area with no cellular reception (underpasses, rural corridors), the sync pill turns yellow: `[● Offline Buffered]`.
- All GPS coordinates, passenger button taps, and fare payments are saved securely in the device's encrypted SQLite database.
- When cellular signal resumes (4G/5G), the app automatically flushes all pending transactions to the central cloud server.

---

## 5. Ending a Trip & Shift Handover

1. Once the vehicle reaches the route terminus or depot, tap **[ 🏁 End Trip ]**.
2. Enter ending **Odometer Reading**.
3. Review the **Shift Summary Screen**:
   - Total Passengers Boarded
   - Total Cash Collected (₱)
   - Total Digital Payments (₱)
   - Net Cash Due to Remit to Depot Cashier
4. Tap **Submit & Sign Off**.
