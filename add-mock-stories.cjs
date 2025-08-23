const { Client, Databases, ID } = require('node-appwrite');

const client = new Client()
  .setEndpoint('https://fra.cloud.appwrite.io/v1')
  .setProject('68a37e9d0029be8228eb');

const databases = new Databases(client);
const DATABASE_ID = '68a37ebb001258d93242';

const mockStories = [
  {
    title: "The Coffee Shop Encounter",
    content: `I never believed in love at first sight until I walked into that little coffee shop on 5th Street. The barista had these incredible green eyes that seemed to hold entire conversations. When she handed me my latte, our fingers touched for just a moment, and I swear I felt electricity.

"First time here?" she asked with a smile that could light up the entire city.

"Yeah, just moved to the neighborhood," I managed to say, trying not to sound like a complete idiot.

"Well, welcome to the best coffee in town. I'm Sarah."

"I'm Alex. And I have a feeling I'm going to become a regular."

That was three months ago. Now I can't imagine starting my day without seeing her smile. Sometimes the most beautiful stories begin with the simplest moments.`,
    summary: "A heartwarming tale about finding unexpected love in everyday places",
    emotion: "love",
    genre: "romance",
    tags: ["love", "coffee", "first-meeting", "romance"],
    isPublished: true,
    likes: 47,
    views: 234,
    userName: "Alex Rivera",
    userId: "user-alex-001"
  },
  {
    title: "The Last Day of Summer",
    content: `The beach was almost empty as I walked along the shore, collecting shells and memories. Tomorrow I'd be starting college, leaving behind everything I'd ever known. The waves seemed to whisper secrets about growing up and letting go.

I found a perfect conch shell, pink and smooth, and held it to my ear. Instead of the ocean's roar, I heard my grandmother's voice from last summer: "Every ending is just a new beginning in disguise, sweetheart."

She was right, as always. As the sun set, painting the sky in shades of orange and purple, I felt something shift inside me. Fear transformed into excitement. The unknown wasn't scary anymore—it was full of possibilities.

I tucked the shell into my pocket, a reminder that some treasures are worth carrying into the future.`,
    summary: "A reflective story about transitions, growing up, and finding courage in change",
    emotion: "nostalgic",
    genre: "coming-of-age",
    tags: ["growing-up", "beach", "memories", "change"],
    isPublished: true,
    likes: 89,
    views: 456,
    userName: "Emma Chen",
    userId: "user-emma-002"
  },
  {
    title: "The Night Shift",
    content: `3 AM in the emergency room. Another sleepless night, another life hanging in the balance. As a nurse, I've seen it all—joy, pain, miracles, and heartbreak. But tonight was different.

A little girl, maybe seven years old, was brought in after a car accident. Her parents were frantic, and she was unconscious. As I monitored her vitals, I whispered stories to her, hoping somehow she could hear me.

"Once upon a time, there was a brave little princess who could heal with her smile..."

Hours passed. Then, just as dawn broke through the hospital windows, her eyes fluttered open. The first thing she did was smile—the most beautiful, healing smile I'd ever seen.

"Are you the story lady?" she whispered.

In that moment, I remembered why I became a nurse. Sometimes healing isn't just about medicine—it's about hope, stories, and the magic of human connection.`,
    summary: "A touching story about a nurse finding renewed purpose through a young patient",
    emotion: "hopeful",
    genre: "drama",
    tags: ["healthcare", "hope", "healing", "purpose"],
    isPublished: true,
    likes: 156,
    views: 789,
    userName: "Dr. Maria Santos",
    userId: "user-maria-003"
  },
  {
    title: "The Art of Letting Go",
    content: `I stood in front of my easel, paintbrush trembling in my hand. For months, I'd been trying to capture the perfect sunset, but every attempt felt hollow, lifeless. My art teacher's words echoed in my mind: "You're painting with your head, not your heart."

Then I remembered the evening my father passed away. We sat together on the porch, watching the sun disappear behind the mountains. He didn't say much, just held my hand and smiled. "Look how beautiful it is," he whispered. "Even endings can be beautiful."

I closed my eyes and let the memory guide my brush. This time, I wasn't trying to paint a sunset—I was painting love, loss, and the bittersweet beauty of goodbye. When I opened my eyes, tears were streaming down my face, but the canvas was alive with emotion.

Sometimes the most beautiful art comes from the deepest pain.`,
    summary: "An artist discovers that true creativity comes from embracing vulnerability and emotion",
    emotion: "melancholy",
    genre: "literary",
    tags: ["art", "grief", "creativity", "healing"],
    isPublished: true,
    likes: 203,
    views: 567,
    userName: "Jordan Kim",
    userId: "user-jordan-004"
  },
  {
    title: "The Midnight Train",
    content: `The train station was eerily quiet at midnight. I clutched my suitcase, second-guessing my decision to leave everything behind and start fresh in a new city. The departure board flickered: "12:15 AM - Platform 3."

As I walked toward the platform, I noticed an elderly man sitting alone on a bench, feeding pigeons from a paper bag. He looked up and smiled.

"Running away or running toward something?" he asked with twinkling eyes.

"I'm not sure," I admitted, sitting beside him.

"I ran away once, sixty years ago. Best decision I ever made. Met my wife on a train just like this one." He pointed to a faded photo in his wallet. "Sometimes you have to get lost to find yourself."

The train's whistle echoed through the station. As I boarded, the old man waved. "Remember," he called out, "every journey begins with a single step onto the unknown."

Looking out the window as the city lights faded, I finally understood—I wasn't running away. I was running toward my future.`,
    summary: "A story about courage, new beginnings, and the wisdom found in unexpected encounters",
    emotion: "determined",
    genre: "adventure",
    tags: ["journey", "courage", "new-beginnings", "wisdom"],
    isPublished: true,
    likes: 124,
    views: 445,
    userName: "Sam Rodriguez",
    userId: "user-sam-005"
  },
  {
    title: "The Recipe for Happiness",
    content: `Grandma's kitchen always smelled like cinnamon and love. After she passed, I inherited her recipe box—hundreds of handwritten cards, each one a memory. But there was one recipe I'd never seen before, tucked behind all the others.

"Recipe for Happiness," it read in her familiar handwriting.

Ingredients:
- 2 cups of laughter (shared with friends)
- 1 tablespoon of tears (they make you appreciate the joy)
- A handful of dreams (never let them go stale)
- 3 generous portions of kindness (give freely)
- A pinch of adventure (life's too short for boring)
- Unlimited love (the secret ingredient)

Instructions: Mix gently with patience. Let rise with hope. Bake with gratitude. Serve warm to everyone you meet.

I smiled through my tears, realizing she'd been teaching me this recipe my whole life. Now it was my turn to share it with the world.`,
    summary: "A heartwarming story about inherited wisdom and the simple ingredients of a happy life",
    emotion: "grateful",
    genre: "family",
    tags: ["family", "wisdom", "recipes", "love"],
    isPublished: true,
    likes: 278,
    views: 892,
    userName: "Isabella Martinez",
    userId: "user-isabella-006"
  },
  {
    title: "The Digital Detox",
    content: `Day 1 without my phone: I feel like I've lost a limb. Day 3: I notice birds singing. Day 7: I have a real conversation with a stranger at the bus stop. Day 14: I read an entire book in one sitting.

It started as a bet with my roommate—who could go longest without social media? But somewhere around day 10, it stopped being about winning and started being about living.

I discovered that sunsets are more beautiful when you're not trying to photograph them. That coffee tastes better when you're not scrolling while drinking it. That people are more interesting when you're actually listening to them instead of thinking about your next post.

Day 30: I turned my phone back on. 847 notifications. I looked at the number, then at the sunset painting the sky outside my window. I turned the phone off again.

Some connections are worth disconnecting for.`,
    summary: "A modern tale about rediscovering authentic connection in our digital age",
    emotion: "peaceful",
    genre: "contemporary",
    tags: ["technology", "mindfulness", "connection", "modern-life"],
    isPublished: true,
    likes: 189,
    views: 623,
    userName: "Tyler Johnson",
    userId: "user-tyler-007"
  },
  {
    title: "The Bookstore Cat",
    content: `Hemingway wasn't just any cat—he was the unofficial mayor of Pages & Dreams bookstore. Every morning, he'd greet customers with a purr and somehow always led them to exactly the book they needed.

Mrs. Chen, the owner, swore he had magical powers. "He's never wrong," she'd say, watching him guide a heartbroken teenager to the poetry section or lead a stressed businessman to the humor aisle.

One rainy Tuesday, a young woman entered, tears streaming down her face. Hemingway approached slowly, rubbed against her legs, then walked purposefully to the back corner. There, on the bottom shelf, sat a worn copy of "The Alchemist."

"How did he know?" she whispered, clutching the book.

Mrs. Chen smiled. "Cats understand the language of the heart. And sometimes, the right book at the right moment can change everything."

The woman left with the book and a small smile. Hemingway curled up in his favorite sunny spot, his work done for the day.`,
    summary: "A whimsical story about a wise bookstore cat who helps people find exactly what they need",
    emotion: "whimsical",
    genre: "magical-realism",
    tags: ["cats", "books", "magic", "healing"],
    isPublished: true,
    likes: 312,
    views: 1024,
    userName: "Luna Park",
    userId: "user-luna-008"
  }
];

async function addMockStories() {
  console.log('📚 Adding realistic mock stories to the database...\n');

  try {
    let successCount = 0;
    
    for (let i = 0; i < mockStories.length; i++) {
      const story = mockStories[i];
      
      console.log(`${i + 1}. Creating "${story.title}" by ${story.userName}...`);
      
      const storyData = {
        ...story,
        createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(), // Random date within last 30 days
        updatedAt: new Date().toISOString(),
        coverImage: ''
      };

      try {
        const result = await databases.createDocument(
          DATABASE_ID,
          'stories',
          ID.unique(),
          storyData
        );
        
        console.log(`   ✅ Created successfully (ID: ${result.$id})`);
        successCount++;
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        console.log(`   ❌ Failed: ${error.message}`);
      }
    }

    console.log(`\n🎉 Successfully added ${successCount}/${mockStories.length} stories!`);
    
    if (successCount > 0) {
      console.log('\n📊 Story Statistics:');
      console.log(`   📚 Total Stories: ${successCount + 1} (including existing)`);
      console.log('   🎭 Genres: Romance, Coming-of-age, Drama, Literary, Adventure, Family, Contemporary, Magical-realism');
      console.log('   😊 Emotions: Love, Nostalgic, Hopeful, Melancholy, Determined, Grateful, Peaceful, Whimsical');
      
      console.log('\n🌐 Your stories section is now populated with engaging content!');
      console.log('   Visit: https://truetickman.web.app/stories');
    }

  } catch (error) {
    console.error('❌ Failed to add mock stories:', error);
  }
}

// Run the script
addMockStories();