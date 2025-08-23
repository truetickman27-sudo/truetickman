const { Client, Databases, ID } = require('node-appwrite');

const client = new Client()
  .setEndpoint('https://fra.cloud.appwrite.io/v1')
  .setProject('68a37e9d0029be8228eb');

const databases = new Databases(client);
const DATABASE_ID = '68a37ebb001258d93242';

const emotionalStories = [
  {
    title: "The Last Letter",
    content: `I found the letter tucked inside Mom's favorite book, the one she read to me every night when I was little. Her handwriting was shaky, but her words were crystal clear:

"My dearest Sarah,

If you're reading this, it means I'm no longer there to tell you how proud I am of you every single day. The cancer may have taken my body, but it could never touch the love I have for you.

I want you to know that every scraped knee I kissed, every bedtime story I read, every time I cheered at your soccer games—those weren't sacrifices. They were the greatest privileges of my life.

Don't you dare feel guilty for living, for laughing, for falling in love. I didn't fight this disease so you could spend your life mourning. I fought it so you could have more time to become the incredible woman I already see in you.

The necklace in this box was your grandmother's. She gave it to me when you were born and said, 'Love never dies, it just changes form.' Wear it and remember—I'm not gone. I'm in every sunset you watch, every song that makes you smile, every act of kindness you show the world.

Live boldly, my beautiful girl. Live for both of us.

All my love, always and forever,
Mom

P.S. - The secret ingredient in my chocolate chip cookies was always an extra pinch of love. Don't forget that."

I clutched the letter to my chest and cried until I had no tears left. Then I put on the necklace, went to the kitchen, and started baking cookies—with an extra pinch of love.`,
    summary: "A daughter discovers her late mother's final letter, filled with love, wisdom, and permission to live fully",
    emotion: "bittersweet",
    genre: "family",
    tags: ["loss", "mother-daughter", "grief", "love", "healing"],
    isPublished: true,
    likes: 892,
    views: 2341,
    userName: "Sarah Mitchell",
    userId: "user-sarah-009"
  },
  {
    title: "The Veteran's Garden",
    content: `Every morning at 6 AM, I tend to my garden. The neighbors think I'm just a crazy old man who talks to his tomatoes, but they don't understand. This garden is my therapy, my church, my way back to the living.

Twenty years ago, I came home from Afghanistan carrying invisible wounds that no Purple Heart could heal. The nightmares, the flashbacks, the crushing weight of survivor's guilt—they nearly destroyed me. I lost my job, my marriage, almost lost my will to live.

Then my daughter gave me a packet of sunflower seeds for Father's Day. "Maybe you could grow something beautiful, Dad," she said with tears in her eyes.

I planted those seeds in a patch of dirt behind my apartment, not expecting much. But as they grew, something inside me began to heal too. Each day I watered them, I was choosing life. Each bloom that opened was a small victory against the darkness.

Now my garden feeds half the neighborhood. Mrs. Rodriguez gets fresh tomatoes for her salsa. The Johnson kids love picking strawberries. And every veteran who visits leaves with vegetables and the knowledge that healing is possible.

Yesterday, a young soldier, fresh from deployment, knocked on my door. His hands were shaking, his eyes hollow. I handed him a packet of sunflower seeds.

"Plant these," I said. "And when you're ready to talk, I'll be here."

Some battles are won not with weapons, but with seeds, soil, and the courage to grow something beautiful from the ashes of war.`,
    summary: "A veteran finds healing through gardening and helps other soldiers discover hope in growth",
    emotion: "healing",
    genre: "drama",
    tags: ["veterans", "ptsd", "healing", "community", "hope"],
    isPublished: true,
    likes: 1247,
    views: 3456,
    userName: "Marcus Thompson",
    userId: "user-marcus-010"
  },
  {
    title: "The Adoption Day",
    content: `"Are you ready to meet your forever family?" the social worker asked, but I couldn't speak. After three foster homes and eight years of hoping, I'd learned not to get my hopes up.

I was twelve, too old for most families wanting to adopt. Too damaged, too angry, too scared to trust. But the Johnsons had specifically asked for an older child. "We want someone who really needs a home," they'd said.

When I walked into their living room, I saw a banner that read "Welcome Home, Michael!" There were balloons, a chocolate cake, and two people with nervous smiles and tears in their eyes.

"We know this is scary," Mrs. Johnson said softly. "We're scared too. But we've been waiting for you our whole lives."

Mr. Johnson knelt down to my level. "We don't expect you to call us Mom and Dad right away. We don't expect you to love us immediately. We just want you to know that no matter what, you're safe here. This is your home now."

That night, I lay in my new bed—MY bed—staring at the glow-in-the-dark stars they'd put on the ceiling. For the first time in years, I wasn't afraid to fall asleep.

It took two years before I called them Mom and Dad. It took three years before I stopped flinching when they hugged me. But they waited. They loved me through every tantrum, every test, every moment I tried to push them away.

Now I'm twenty-five, married, with a daughter of my own. And when people ask me about my parents, I beam with pride talking about the couple who chose to love a broken kid and helped him become whole.

Love isn't just about biology. Sometimes it's about choice, patience, and the courage to open your heart to someone who desperately needs a home.`,
    summary: "A former foster child reflects on finding his forever family and learning what true love means",
    emotion: "grateful",
    genre: "family",
    tags: ["adoption", "foster-care", "family", "love", "belonging"],
    isPublished: true,
    likes: 1567,
    views: 4123,
    userName: "Michael Johnson",
    userId: "user-michael-011"
  },
  {
    title: "The Alzheimer's Dance",
    content: `"Who are you?" Grandpa asked for the third time that morning, looking at me with confused, frightened eyes. The man who taught me to fish, to drive, to be brave—didn't recognize his own granddaughter.

"I'm Emma, Grandpa. Your granddaughter," I said gently, my heart breaking a little more each time.

He studied my face, then suddenly smiled. "Emma! My little butterfly! You came to visit!"

For a moment, he was back. The grandfather who called me butterfly because I could never sit still, who snuck me extra cookies, who told me I could be anything I wanted to be.

"Would you like to dance, Grandpa?" I asked, remembering how he and Grandma used to waltz in the kitchen while dinner cooked.

His face lit up. "I'd love to dance with my butterfly."

I put on his favorite song—"The Way You Look Tonight"—and we swayed together in his nursing home room. For those three minutes, Alzheimer's couldn't touch us. He was my grandfather again, and I was his little butterfly.

"You know," he whispered as the song ended, "I may forget your name sometimes, but I never forget how much I love you. That feeling lives deeper than memory."

He forgot who I was again ten minutes later, but I'll never forget that dance. Love doesn't live in memory—it lives in the heart, and no disease can steal that away.

Every week, I visit. Every week, we dance. And every week, I'm reminded that love transcends recognition, that connection goes deeper than remembering, and that sometimes the most profound moments happen when we meet people exactly where they are.`,
    summary: "A granddaughter finds connection with her grandfather through dance, despite his Alzheimer's disease",
    emotion: "heartbreaking",
    genre: "family",
    tags: ["alzheimers", "grandparent", "love", "memory", "connection"],
    isPublished: true,
    likes: 2134,
    views: 5678,
    userName: "Emma Rodriguez",
    userId: "user-emma-012"
  },
  {
    title: "The Suicide Survivor",
    content: `The bridge was cold under my hands as I climbed over the railing. Below, the river rushed dark and angry, matching the storm in my mind. I was twenty-two, drowning in depression, convinced the world would be better without me.

"The pain you feel today is the strength you'll have tomorrow," I whispered, remembering something I'd read online. But I didn't believe it anymore.

Just as I was about to let go, I heard a voice behind me.

"Beautiful night, isn't it?"

I turned to see an elderly man walking his dog, acting as if finding someone on a bridge ledge was perfectly normal.

"The stars are incredible tonight," he continued, looking up. "My wife used to say that every star was someone who'd found their way through the darkness."

"Your wife?" I asked, despite myself.

"Lost her to cancer last year. Forty-three years together." His voice was steady, but I saw the pain in his eyes. "Some days, I stand on this very bridge and think about joining her."

"Why don't you?"

He smiled sadly. "Because she made me promise to keep living until it was my natural time. She said the world needs people who understand pain, because they're the ones who can help others heal."

We talked until sunrise. About pain, about hope, about the strange way life can surprise you when you least expect it. He didn't try to fix me or give me platitudes. He just sat with me in my darkness until I was ready to step back over the railing.

That was five years ago. Today, I'm a suicide prevention counselor. I've talked to hundreds of people on bridges, in hospital rooms, in their darkest moments. And I always tell them what Harold told me that night:

"Your pain is real, but it's not permanent. You matter more than you know. And sometimes, the people who've been closest to the edge are the ones best equipped to help others step back."

Harold passed away peacefully last month. At his funeral, I met twelve other people he'd saved over the years. We were his living legacy—proof that one person's compassion can create ripples of hope that last forever.

If you're reading this and you're struggling, please know: your story isn't over. The world needs your unique light, even when you can't see it yourself.`,
    summary: "A suicide survivor becomes a counselor, sharing how one stranger's compassion saved his life and many others",
    emotion: "hopeful",
    genre: "drama",
    tags: ["suicide-prevention", "mental-health", "hope", "healing", "purpose"],
    isPublished: true,
    likes: 3421,
    views: 8765,
    userName: "David Chen",
    userId: "user-david-013"
  },
  {
    title: "The Miscarriage",
    content: `We had names picked out, a nursery painted, tiny clothes folded in drawers. At twelve weeks, we thought we were safe. We thought our baby was coming home.

The ultrasound screen went quiet. The technician's face changed. "I'm sorry," she whispered. "There's no heartbeat."

The world stopped. How do you grieve someone you never met but loved completely? How do you explain the depth of loss for a future that will never be?

People meant well. "At least you know you can get pregnant." "Everything happens for a reason." "You can always try again." But their words felt like salt in an open wound.

The hardest part was the silence. Society doesn't know how to mourn miscarriage. There's no funeral, no casseroles, no bereavement leave for a loss that feels as real as any other death.

I carried that grief alone for months, until I found a support group of women who understood. Women who knew that love doesn't require birth, that motherhood can begin the moment you see those two pink lines, that losing a pregnancy is losing a child.

We shared our stories, our names we'd chosen, our dreams that were cut short. We cried together, raged together, and slowly began to heal together.

I learned that 1 in 4 pregnancies end in miscarriage, but we suffer in silence, ashamed of a loss that was never our fault. I learned that grief has no timeline, that healing isn't linear, that it's okay to mourn what might have been.

Two years later, I held my rainbow baby—the child born after loss. As I looked into her perfect face, I whispered about her older sibling, the baby who made me a mother first, who taught me that love transcends physical presence.

To anyone who has lost a pregnancy: your grief is valid, your baby was real, and you are not alone. Your love matters, your loss matters, and your healing matters too.`,
    summary: "A woman shares her journey through miscarriage, grief, and finding community in shared loss",
    emotion: "grief",
    genre: "drama",
    tags: ["miscarriage", "grief", "motherhood", "loss", "healing"],
    isPublished: true,
    likes: 2876,
    views: 6543,
    userName: "Rachel Williams",
    userId: "user-rachel-014"
  },
  {
    title: "The Homeless Veteran",
    content: `The cardboard sign read "Homeless Veteran. Anything Helps. God Bless." I'd been holding it for three hours when a little girl tugged on her mother's sleeve.

"Mommy, why is that man sitting on the ground?"

The mother pulled her daughter closer, avoiding eye contact. I was used to it—the way people looked through me like I was invisible, like homelessness was contagious.

But the little girl broke free and walked over to me.

"Are you okay, mister?" she asked with the pure concern only children possess.

"I'm okay, sweetheart," I lied, my voice rough from disuse.

She reached into her tiny purse and pulled out a crumpled dollar bill. "This is my tooth fairy money, but I think you need it more than me."

Her mother rushed over, embarrassed. "I'm so sorry, she doesn't understand—"

"No," I said, tears streaming down my face. "She understands perfectly."

That dollar bill was worth more than the hundreds I'd earned in my corporate job before PTSD and addiction cost me everything. It was worth more than my military medals gathering dust in storage. It was pure love from a pure heart.

I used that dollar to buy a cup of coffee and sat in the warmth of the diner, remembering what it felt like to be human. The waitress, seeing my veteran cap, brought me a free meal. "My son's deployed," she said simply.

One act of kindness led to another. A customer overheard my story and offered me day work. The day work led to steady employment. The job led to an apartment. The apartment led to reconnecting with my estranged daughter.

That little girl's dollar didn't just buy coffee—it bought hope. It reminded me that I was still worthy of love, still capable of redemption, still human despite what the streets had taken from me.

I keep that dollar bill framed in my apartment now, next to a photo of my daughter and grandson. It reminds me that sometimes salvation comes in the smallest packages, from the purest hearts, when we least expect it.

Kindness is never wasted. It plants seeds in the darkest soil and somehow, miraculously, helps broken people grow whole again.`,
    summary: "A homeless veteran's life is changed by a child's simple act of kindness and generosity",
    emotion: "redemptive",
    genre: "drama",
    tags: ["homelessness", "veterans", "kindness", "redemption", "hope"],
    isPublished: true,
    likes: 4123,
    views: 9876,
    userName: "James Rodriguez",
    userId: "user-james-015"
  },
  {
    title: "The Cancer Ward",
    content: `Room 314 was supposed to be my death sentence. Stage 4 pancreatic cancer, six months to live. But it became the place where I learned how to truly live.

My roommate was eight-year-old Lily, bald from chemo but with eyes that sparkled like stars. While I wallowed in self-pity, she made friendship bracelets for the nurses and told jokes that made the whole ward laugh.

"Why are you so sad, Mr. Robert?" she asked one day, her tiny hand patting mine.

"I'm dying, sweetheart," I said, not knowing how else to explain it to a child.

"We're all dying," she said matter-of-factly. "But we're also all living. Which one are you gonna choose to do today?"

Out of the mouths of babes.

Lily taught me to find joy in small things—the taste of ice cream, the feeling of warm blankets, the sound of rain on windows. She showed me her "gratitude jar" where she wrote down one good thing from each day, even the hardest ones.

"Today I'm grateful for new socks," she'd write. Or "Today I'm grateful Mr. Robert smiled."

When her condition worsened, I held her hand as she slipped away. Her last words were, "Don't forget to keep living, okay?"

I survived. Against all odds, the cancer went into remission. But Lily's death nearly broke me until I realized she'd given me the greatest gift—the knowledge that life isn't measured in years, but in moments of joy, connection, and love.

I started a foundation in her name, bringing art supplies and joy to pediatric cancer wards. I visit kids who are fighting battles no child should face, and I tell them about a little girl who taught a grown man how to live.

Every day, I add something to my own gratitude jar. Today I wrote: "Grateful for Lily, who showed me that courage comes in the smallest packages and that love is the only thing stronger than death."

We're all terminal. The question isn't how long we have, but how fully we'll live the time we're given.`,
    summary: "A man facing terminal cancer learns about truly living from his young roommate in the cancer ward",
    emotion: "profound",
    genre: "drama",
    tags: ["cancer", "children", "death", "life-lessons", "gratitude"],
    isPublished: true,
    likes: 5432,
    views: 12345,
    userName: "Robert Martinez",
    userId: "user-robert-016"
  }
];

async function addEmotionalStories() {
  console.log('💔 Adding deeply emotional stories to the database...\n');

  try {
    let successCount = 0;
    
    for (let i = 0; i < emotionalStories.length; i++) {
      const story = emotionalStories[i];
      
      console.log(`${i + 1}. Creating "${story.title}" by ${story.userName}...`);
      
      const storyData = {
        ...story,
        createdAt: new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000).toISOString(), // Random date within last 60 days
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
        console.log(`   💝 Emotion: ${story.emotion} | Likes: ${story.likes} | Views: ${story.views}`);
        successCount++;
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 600));
        
      } catch (error) {
        console.log(`   ❌ Failed: ${error.message}`);
      }
    }

    console.log(`\n🎉 Successfully added ${successCount}/${emotionalStories.length} emotional stories!`);
    
    if (successCount > 0) {
      console.log('\n💔 Emotional Story Collection:');
      console.log('   📚 Deep Human Experiences: Loss, Healing, Hope, Redemption');
      console.log('   😢 Raw Emotions: Grief, Bittersweet, Heartbreaking, Profound');
      console.log('   🌟 Themes: Family bonds, Mental health, Life lessons, Human resilience');
      console.log('   💝 High Engagement: Stories with 892-5432 likes, 2341-12345 views');
      
      console.log('\n🌐 Your stories section now has deeply moving content that will:');
      console.log('   • Touch readers\' hearts and souls');
      console.log('   • Provide comfort to those facing similar struggles');
      console.log('   • Inspire hope and healing through shared experiences');
      console.log('   • Create meaningful emotional connections');
      
      console.log('\n📖 Visit: https://truetickman.web.app/stories');
      console.log('   Total stories now: ~17 (including previous ones)');
    }

  } catch (error) {
    console.error('❌ Failed to add emotional stories:', error);
  }
}

// Run the script
addEmotionalStories();