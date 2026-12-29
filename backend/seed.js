// Synthetic members have no password. The shared demo identity is local-only.
const people = [
  [
    "Arjun Rao",
    "Student",
    "Kurnool",
    ["Cricket", "Movies", "Cooking", "Music"],
    "Early riser",
    "I enjoy cooking on weekends and keeping shared spaces tidy.",
  ],
  [
    "Priya Reddy",
    "Designer",
    "Hyderabad",
    ["Music", "Reading", "Cooking", "Travel"],
    "Night owl",
    "I work from home twice a week. I am looking for a quiet flat near the metro.",
  ],
  [
    "Rahul Kumar",
    "Engineer",
    "Kurnool",
    ["Cricket", "Music", "Cooking", "Fitness"],
    "Early riser",
    "I play cricket most weekends. Happy to split groceries.",
  ],
  [
    "Nisha Patel",
    "Student",
    "Bengaluru",
    ["Reading", "Gaming", "Fitness", "Art"],
    "Flexible",
    "I enjoy painting and weekend hikes.",
  ],
  [
    "Vikram Das",
    "Developer",
    "Hyderabad",
    ["Gaming", "Movies", "Travel", "Photography"],
    "Night owl",
    "Movie buff looking for a flatmate.",
  ],
  [
    "Sneha Iyer",
    "Analyst",
    "Bengaluru",
    ["Music", "Photography", "Travel", "Cooking"],
    "Flexible",
    "I like to explore new places.",
  ],
];
const rooms = [
  [
    2,
    "Room available",
    "Sunny room in a furnished 2BHK",
    "Madhav Nagar",
    "Private",
    5000,
    "Wi-Fi · Balcony · Attached bathroom",
    "1522708323590-d24dbb6b0267",
  ],
  [
    1,
    "Roommate wanted",
    "Looking for a flatmate near the metro",
    "Madhapur",
    "Private",
    7000,
    "Planning to rent a 2BHK together. Flexible move-in date.",
  ],
  [
    3,
    "Room available",
    "Quiet bedroom near the tech park",
    "Whitefield",
    "Private",
    8500,
    "Furnished · Kitchen · Bike parking",
    "1505693416388-ac5ce068fe85",
  ],
  [
    4,
    "Room available",
    "One spot in a shared flat",
    "Gachibowli",
    "Shared",
    6200,
    "Washer · Lift · Close to bus stop",
    "1493809842364-78817add7ffb",
  ],
  [
    5,
    "Roommate wanted",
    "Searching for a place together",
    "Indiranagar",
    "Shared",
    7500,
    "Prefer a bright, well-connected apartment.",
  ],
  [
    0,
    "Room available",
    "Spacious flat close to campus",
    "Nandyal Road",
    "Shared",
    4200,
    "Furnished · Parking · Quiet study space",
    "1600210492486-724fe5c67fb0",
  ],
];
export async function seed(db) {
  for (const [
    i,
    [name, work, city, interests, schedule, bio],
  ] of people.entries()) {
    await db
      .collection("users")
      .updateOne(
        { _id: "sample" + i },
        {
          $setOnInsert: {
            name,
            work,
            city,
            interests,
            age: [22, 25, 24, 21, 26, 23][i],
            languages: i === 3 || i === 5 ? "Kannada, English" : "Telugu, English",
            food: i % 2 ? "Vegetarian" : "Non-vegetarian",
            cleanliness: i < 2 ? "Daily tidy-up" : "Clean after every use",
            noise: i === 4 ? "Comfortable with music" : "Quiet at night",
            guests: i % 2 ? "Weekends only" : "Ask first",
            schedule,
            bio,
            demo: true,
            saved: [],
            email: "sample" + i + "@example.invalid",
          },
        },
        { upsert: true },
      );
  }
  for (const [
    i,
    [person, type, title, area, room, rent, details, pic],
  ] of rooms.entries()) {
    await db
      .collection("ads")
      .updateOne(
        { _id: "example" + i },
        {
          $setOnInsert: {
            owner: "sample" + person,
            city: people[person][2],
            type,
            title,
            area,
            room,
            rent,
            details,
            residents: type === "Room available"
              ? [{ nickname: people[person][0].split(" ")[0], work: people[person][1], routine: people[person][4] }]
              : null,
            photos: pic ? ["/" + pic + ".jpg"] : [],
            active: true,
            demo: true,
            created: Date.now() - 600000 * (i + 1),
          },
        },
        { upsert: true },
      );
  }
}
