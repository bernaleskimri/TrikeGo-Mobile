## My system: TrikeGo: Tricycle Dispatch for a TODA

**Developer:** Name: Kimri H. Bernales, Section: BSIT-3D

### The problem in my own words
Residents living in far puroks of Sta. Lumina and tricycle drivers face daily inefficiencies, as passengers must walk to the terminal or wait by the road while drivers sit idle in queues. TrikeGo resolves this problem by providing an automated digital dispatch platform that connects passenger ride requests directly with available drivers for streamlined, orderly pickups.

### Roles
| Role | What they can do |
| Passenger | Request a ride by dropping a pickup point on the map, track ride status (accepted, arriving, on trip, completed), and cancel their own pending rides. |
| Driver | Toggle their availability status, view open ride requests in the queue, and accept requests (the first driver to accept secures the trip). |
| Dispatcher | Manage all registered drivers, oversee all active trips, and manually reassign or cancel any ride request as needed. |

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| Ride requests | id, passenger_id, pickup_lat, pickup_lng, status, created_at |
| Drivers | id, user_id, license_number, tricycle_plate, is_available |
| Trips | id, ride_id, driver_id, status, accepted_at, completed_at|

### Key feature
The system blocks multiple drivers from claiming the exact same ride simultaneously, ensuring that only the first driver to accept secures the trip. This must be enforced on the server in PHP to prevent race conditions and stop users from bypassing client-side React restrictions using direct API requests.

### Rules (who can do what)
- Passengers can request and cancel only their own individual rides.
- Drivers can view open requests and accept them, but only the first driver to accept secures the assignment.
- Only the dispatcher is authorized to manage drivers and can reassign or cancel any ride in the system.
```
