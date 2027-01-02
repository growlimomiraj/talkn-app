import Link from "next/link";

export type Guide = {
  slug: string;
  /** Search result title. The page heading is `heading`. */
  title: string;
  heading: string;
  description: string;
  updated: string; // YYYY-MM-DD, change it when the text changes
  related: string[];
  body: React.ReactNode;
};

const Rooms = ({ children }: { children: React.ReactNode }) => <Link href="/rooms">{children}</Link>;
const To = ({ slug, children }: { slug: string; children: React.ReactNode }) => <Link href={`/guides/${slug}`}>{children}</Link>;
const Out = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} rel="noopener">{children}</a>;

export const GUIDES: Guide[] = [
  {
    slug: "practice-english-speaking-online-free",
    title: "Practice English Speaking Online Free With Real People",
    heading: "How to practice English speaking online for free",
    description: "Five free ways to practice speaking English online, what each one is good for, and a simple weekly plan you can start today.",
    updated: "2026-12-29",
    related: ["talk-to-strangers-to-practice-english", "english-speaking-partner", "practice-english-speaking-alone"],
    body: (
      <>
        <p>You learn to speak by speaking. Videos and apps teach you words, but they do not make you find those words while another person is waiting. That is the skill most learners are missing, and you can train it without paying anyone.</p>
        <h2>Five free ways, compared</h2>
        <table>
          <thead><tr><th>Way</th><th>Good for</th><th>Weak point</th></tr></thead>
          <tbody>
            <tr><td>Live voice rooms</td><td>Real conversation at any hour, with no planning</td><td>The people and the topic change every time</td></tr>
            <tr><td><To slug="language-exchange">Language exchange</To></td><td>Regular practice with one person you get to know</td><td>Half the time goes to your language, and partners can disappear</td></tr>
            <tr><td>Friends learning English</td><td>Low pressure and easy to arrange</td><td>You may share the same mistakes</td></tr>
            <tr><td>AI voice chat</td><td>Trying sentences with nobody listening</td><td>It is patient in a way people are not</td></tr>
            <tr><td><To slug="practice-english-speaking-alone">Talking to yourself</To></td><td>Fluency, any time, anywhere</td><td>Nobody asks you a question you did not expect</td></tr>
          </tbody>
        </table>
        <p>Nobody needs all five. Pick one way with people and one way alone. The first gives you surprise, the second gives you repetition.</p>
        <h2>How a voice room works</h2>
        <p>On DunyaTalk a room is a small voice call that anyone can join, with up to 10 people. Before you enter you can see its language, level, topic and who is inside.</p>
        <ol>
          <li><Rooms>Open the list of rooms</Rooms> and choose one at your level.</li>
          <li>Pick a display name. You do not need an account.</li>
          <li>You arrive muted. Listen until you understand what the talk is about.</li>
          <li>Unmute, say hello and add one sentence. One is enough for the first day.</li>
        </ol>
        <p>If no room is open when you visit, create one and send the link to a friend or a study group. Two people are enough for a good conversation.</p>
        <h2>A weekly plan that fits a busy life</h2>
        <ul>
          <li><b>Monday, Wednesday, Friday:</b> 10 minutes alone. Describe your day out loud, without stopping to correct yourself.</li>
          <li><b>Tuesday, Thursday:</b> 20 minutes with people, in a room or with a partner.</li>
          <li><b>Weekend:</b> one longer talk of 30 minutes or more on a topic you chose before.</li>
        </ul>
        <p>That is about an hour and a half of speaking. In an hour-long class of twenty, each student gets about three minutes of it.</p>
        <h2>How to get more from every conversation</h2>
        <ul>
          <li><b>Bring a topic.</b> Three questions on paper remove most silences. Take some from our <To slug="english-conversation-topics">list of conversation topics</To>.</li>
          <li><b>Write down what you could not say.</b> After the call, look up those two or three things. They are the words you really need.</li>
          <li><b>Ask for one kind of correction.</b> “Please tell me when my past tense is wrong” works better than “please correct me.”</li>
          <li><b>Tell the same story twice.</b> The second time, with other people, comes out faster and cleaner.</li>
        </ul>
        <h2>How to know it is working</h2>
        <p>Record yourself speaking for one minute about your weekend. Keep the file. Do it again after four weeks on the same subject and listen to both. Look for shorter pauses and fewer restarts, not for a perfect accent.</p>
      </>
    ),
  },
  {
    slug: "talk-to-strangers-to-practice-english",
    title: "Talk to Strangers to Practice English: How to Do It Safely",
    heading: "Talk to strangers to practice English, safely",
    description: "Why strangers make good English practice, how to start the conversation, what to say when it gets quiet, and the safety rules to keep.",
    updated: "2026-12-30",
    related: ["scared-to-speak-english", "english-small-talk", "english-conversation-topics"],
    body: (
      <>
        <p>Friends already know what you mean. They finish your sentences and guess your missing words. A stranger cannot, so you have to explain clearly. That is hard for the first five minutes and very good for your English after that.</p>
        <h2>Why strangers can be easier</h2>
        <ul>
          <li>They have no old picture of you, so there is less to be embarrassed about.</li>
          <li>You can ask the same simple questions again with each new person until they come out without thinking.</li>
          <li>You hear many accents, which is what English sounds like in real work and travel.</li>
        </ul>
        <h2>The first two minutes</h2>
        <p>Use the same opening every time. It gives you a safe start while you get used to the voices.</p>
        <ul>
          <li>“Hi, I’m Sara. Can you hear me well?”</li>
          <li>“I’m learning English, so please tell me if something is not clear.”</li>
          <li>“Where are you calling from? What time is it there?”</li>
          <li>“What do you usually talk about here?”</li>
        </ul>
        <h2>When you do not understand</h2>
        <p>Do not pretend. Good speakers stop and check all the time.</p>
        <ul>
          <li>“Sorry, could you say that more slowly?”</li>
          <li>“What does ‘awkward’ mean?”</li>
          <li>“So you moved there for work, is that right?”</li>
        </ul>
        <p>Which one to use depends on what you missed. Here is <To slug="what-to-say-when-you-dont-understand">what to say when you don’t understand</To>, problem by problem.</p>
        <h2>When it gets quiet</h2>
        <p>Ask about the last thing the person said. If they mentioned a brother, ask about the brother. If that fails, change the subject openly: “Can I ask you something different? What did you eat today?”</p>
        <h2>Safety rules</h2>
        <ul>
          <li><b>Use a first name or a nickname.</b> Keep your full name, address, school and workplace to yourself.</li>
          <li><b>Never send money or codes.</b> A person who asks for money, a gift card or a login code is not there to practice English.</li>
          <li><b>Stay in the room.</b> Be careful with anyone who wants to move you to another app in the first conversation.</li>
          <li><b>Leave when you want.</b> You do not owe a stranger a reason. “I have to go, bye” is a complete answer.</li>
          <li><b>Remember that others can record.</b> Do not say anything you would not want repeated.</li>
        </ul>
        <p>On DunyaTalk you can block a person or report them from their profile, and the host of a room can mute or remove people. DunyaTalk does not record calls. The voice connection is usually direct between browsers, which means people in your room could see your IP address and roughly where you are. Our <Link href="/privacy">privacy policy</Link> explains this in plain words.</p>
        <h2>Try it today</h2>
        <p><Rooms>Choose a room</Rooms>, stay muted for five minutes, then say one sentence from the list above. If speaking to people you do not know makes you nervous, read <To slug="scared-to-speak-english">what to do when you are scared to speak English</To> first.</p>
      </>
    ),
  },
  {
    slug: "practice-english-speaking-alone",
    title: "How to Practice English Speaking Alone at Home",
    heading: "How to practice English speaking alone at home",
    description: "Seven speaking exercises you can do at home without a partner, with examples and a 15-minute daily routine.",
    updated: "2026-12-29",
    related: ["shadowing-technique", "improve-english-speaking-skills", "practice-english-speaking-online-free"],
    body: (
      <>
        <p>You can build a lot of fluency with nobody else in the room. Practicing alone lets you repeat, go slowly and make mistakes for free. What it cannot give you is a surprise, so add real conversation when you are ready.</p>
        <h2>Seven exercises</h2>
        <h3>1. Say what you are doing</h3>
        <p>Speak while you cook, clean or walk. “I’m cutting the onions. The knife isn’t very sharp. I need to buy a new one.” Easy words are fine. The goal is to stop translating in your head.</p>
        <h3>2. The 3-2-1 talk</h3>
        <p>Choose a topic and talk for three minutes. Then give the same talk in two minutes, and again in one. You will drop the pauses and keep the important parts.</p>
        <h3>3. Shadowing</h3>
        <p>Play a short recording and speak along with it, just behind the voice. It trains rhythm and listening. Here is <To slug="shadowing-technique">how to do shadowing step by step</To>.</p>
        <h3>4. Answer questions out loud</h3>
        <p>Take five questions from our <To slug="english-conversation-topics">topic list</To> and answer each for one minute. Do not write the answer first.</p>
        <h3>5. Retell something</h3>
        <p>Watch a two-minute video, close it and explain it in your own words. When you miss a word, describe it: “the thing you use to open a bottle.” That is a real speaking skill.</p>
        <h3>6. Play both people</h3>
        <p>Act out a scene you will meet in real life: a job interview, a doctor’s visit, returning shoes to a shop. Say both sides. When the real day comes, you have already said the sentences.</p>
        <h3>7. Record and listen</h3>
        <p>Record one minute. Listen once and choose a single thing to fix, such as a missing “s” in “he works”. Record again. Fixing one thing works better than hating ten.</p>
        <h2>A 15-minute daily routine</h2>
        <table>
          <thead><tr><th>Minutes</th><th>What to do</th></tr></thead>
          <tbody>
            <tr><td>0 to 3</td><td>Say what you did today, without stopping</td></tr>
            <tr><td>3 to 8</td><td>Shadow a one-minute recording four or five times</td></tr>
            <tr><td>8 to 13</td><td>Answer three questions out loud</td></tr>
            <tr><td>13 to 15</td><td>Record one answer and fix one thing</td></tr>
          </tbody>
        </table>
        <h2>Mistakes to avoid</h2>
        <ul>
          <li><b>Practicing silently.</b> Thinking in English helps, but your mouth needs practice too.</li>
          <li><b>Reading from a script.</b> That trains reading. Use three key words instead of full sentences.</li>
          <li><b>Waiting until you are ready for people.</b> That day does not arrive by itself.</li>
        </ul>
        <h2>When to add other people</h2>
        <p>If you can talk about your day for two minutes, even with mistakes, you are ready. In a <Rooms>DunyaTalk room</Rooms> you arrive muted, so your first visit can be listening only.</p>
      </>
    ),
  },
  {
    slug: "scared-to-speak-english",
    title: "Scared to Speak English? 8 Steps That Help",
    heading: "Scared to speak English? Start here",
    description: "If you understand English but freeze when you have to speak, these eight small steps take you from silent listening to real conversation.",
    updated: "2027-01-02",
    related: ["talk-to-strangers-to-practice-english", "practice-english-speaking-alone", "english-small-talk"],
    body: (
      <>
        <p>You read English well. You understand films. Then someone asks you a simple question and your head goes empty. This is very common, and it does not mean your English is bad. Understanding and speaking are different skills, and you have probably practiced one far more than the other.</p>
        <h2>What the fear usually says</h2>
        <ul>
          <li><b>“They will laugh at my mistakes.”</b> Most people are busy thinking about their own next sentence, especially other learners.</li>
          <li><b>“I won’t understand them.”</b> Sometimes you won’t, and it is fine to ask: “Sorry, could you say that again?” Before your first conversation, learn two or three lines from <To slug="what-to-say-when-you-dont-understand">what to say when you don’t understand</To>.</li>
          <li><b>“My accent is bad.”</b> Everyone has an accent. The question is whether people understand you.</li>
          <li><b>“I need more grammar first.”</b> You can have a real conversation with the present, the past and “going to”.</li>
        </ul>
        <h2>Eight steps, from easy to brave</h2>
        <p>Stay on a step until it feels a little boring. Then take the next one.</p>
        <ol>
          <li><b>Speak alone.</b> Two minutes a day about anything at all.</li>
          <li><b>Record yourself and listen once.</b> Your voice will sound strange. It does to everyone.</li>
          <li><b>Send a voice message</b> in English to one friend.</li>
          <li><b>Listen to a live conversation.</b> Join a voice room muted and leave when you like. Nobody expects you to talk.</li>
          <li><b>Write in the chat</b> of that room. You are now part of the conversation.</li>
          <li><b>Unmute for one prepared sentence.</b> “Hi, I’m Ali from Lahore. I’m a bit nervous, so I’ll mostly listen.” When that feels easy, try a <To slug="introduce-yourself-in-english">10-second introduction</To>.</li>
          <li><b>Ask one question.</b> Asking is easier than answering, and people enjoy being asked.</li>
          <li><b>Stay for ten minutes.</b> By now you will notice that the fear was biggest before you started.</li>
        </ol>
        <h2>What to do when your mind goes blank</h2>
        <p>Learn three phrases so well that you can say them half asleep:</p>
        <ul>
          <li>“Let me think for a second.”</li>
          <li>“How can I say this…”</li>
          <li>“Sorry, I lost the word. It’s like a…”</li>
        </ul>
        <p>They keep your turn and give you a few seconds. Fluent speakers use them every day.</p>
        <h2>Two rules that take the pressure off</h2>
        <p><b>Finish the sentence.</b> Do not go back to fix the grammar. A finished sentence with a mistake is better than three perfect beginnings.</p>
        <p><b>Count attempts, not mistakes.</b> Your target this week is five sentences to other people. They can be bad sentences. They still count.</p>
        <h2>If the fear is much bigger than English</h2>
        <p>If speaking to anyone, in any language, makes you panic or avoid daily life, a language guide is not enough. Talking to a doctor or counsellor can help.</p>
        <h2>A gentle place to begin</h2>
        <p>DunyaTalk was made with quiet people in mind. You always enter a <Rooms>voice room</Rooms> muted, you can use a nickname, and listening for as long as you like is normal.</p>
      </>
    ),
  },
  {
    slug: "what-to-say-when-you-dont-understand",
    title: "What to Say When You Don’t Understand Someone in English",
    heading: "What to say when you don’t understand someone in English",
    description: "Polite ways to ask someone to repeat, slow down or explain in English, sorted by what went wrong, with worked examples and a practice game.",
    updated: "2026-12-30",
    related: ["scared-to-speak-english", "talk-to-strangers-to-practice-english", "english-speaking-for-beginners"],
    body: (
      <>
        <p>If you missed everything, say “Sorry, could you say that again?” If you caught part of it, say that part and ask only for the rest: “Sorry, you’re moving when?” The second way is usually better. The other person knows exactly what to repeat, and can hear that you were listening.</p>
        <p>Asking is normal, and not only for learners. Researchers who studied <Out href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4573759/">informal conversations in 12 languages</Out> found that people stop to fix a problem like this about once every 1.4 minutes on average. They also found that people tend to ask the most specific question they can.</p>
        <h2>Match the question to the problem</h2>
        <p>“I don’t understand” is true, but it does not tell the other person how to help. They may say the same thing again, only louder. First notice what went wrong.</p>
        <table>
          <thead><tr><th>What went wrong</th><th>What to say</th></tr></thead>
          <tbody>
            <tr><td>You heard nothing clearly</td><td>Sorry, could you say that again?</td></tr>
            <tr><td>You missed one part</td><td>Sorry, the meeting is when?</td></tr>
            <tr><td>It was too fast</td><td>Could you say that a little more slowly, please?</td></tr>
            <tr><td>One word is new</td><td>What does “stubborn” mean?</td></tr>
            <tr><td>You know the words but not the meaning</td><td>What do you mean by “it’s up in the air”?</td></tr>
            <tr><td>You think you understood, but you are not sure</td><td>So you’re not coming on Friday. Is that right?</td></tr>
            <tr><td>You stopped following a long story</td><td>Sorry, I’m lost. Can you go back a bit? Who’s Daniel?</td></tr>
            <tr><td>The sound is bad</td><td>You’re breaking up. Could you say the last part again?</td></tr>
          </tbody>
        </table>
        <h2>One sentence, seven questions</h2>
        <p>Imagine that a friend says this quickly:</p>
        <blockquote>My sister’s landlord wants her out by the thirtieth, so she’s looking for a place near the station.</blockquote>
        <p>Here is a good question for each case.</p>
        <table>
          <thead><tr><th>What you caught</th><th>What to ask</th></tr></thead>
          <tbody>
            <tr><td>Almost nothing</td><td>Sorry, could you say that again?</td></tr>
            <tr><td>Only “my sister” and “looking for”</td><td>Sorry, your sister is looking for what?</td></tr>
            <tr><td>Everything except the date</td><td>Sorry, she has to leave by when?</td></tr>
            <tr><td>A date, but was it 13 or 30?</td><td>Was that the thirteenth or the thirtieth?</td></tr>
            <tr><td>Every word, but “landlord” is new to you</td><td>What’s a landlord?</td></tr>
            <tr><td>Every word, but not the meaning of “wants her out”</td><td>Does “wants her out” mean she has to leave?</td></tr>
            <tr><td>All of it, you think</td><td>So she has to move by the thirtieth. Is that right?</td></tr>
          </tbody>
        </table>
        <p>Only the first question makes your friend repeat everything. Your friend can answer the others in a few words: “a place to live”, “the thirtieth”, “the person you rent from”.</p>
        <p>Pairs like thirteen and thirty are easy to mix up, for fluent speakers too. If you are still not sure, ask for the digits: “One three or three zero?”</p>
        <h2>How to ask about the part you missed</h2>
        <p>Repeat what you heard, change “I” or “we” to “you”, and put a question word where the missing part was. Let your voice go up at the end.</p>
        <ul>
          <li>You hear “We moved here in…” and miss the year. Ask: “Sorry, you moved here when?”</li>
          <li>You hear “It cost…” and miss the price. Ask: “Sorry, it cost how much?”</li>
        </ul>
        <p>Drop the small word before a year, a place or a way to travel: “in 2019” becomes “when”, “in Izmir” becomes “where”, “by boat” becomes “how”.</p>
        <p>This is not the word order you learned for questions, but English speakers use it all the time for this job. Keep your voice light. In a shocked voice, “It cost how much?” means “That is far too expensive!” The usual order is fine too: “Sorry, how much did it cost?”</p>
        <h2>Small changes that sound more polite</h2>
        <table>
          <thead><tr><th>Instead of</th><th>Say</th><th>Why</th></tr></thead>
          <tbody>
            <tr><td>What?</td><td>Sorry?</td><td>“What?” is fine with friends. With other people it can sound annoyed.</td></tr>
            <tr><td>Repeat, please.</td><td>Could you say that again?</td><td>The first one sounds like a teacher giving an order.</td></tr>
            <tr><td>I don’t understand you.</td><td>Sorry, I didn’t catch that.</td><td>The first one can sound like a complaint about how they speak.</td></tr>
            <tr><td>Speak slowly.</td><td>Could you slow down a little, please?</td><td>“Could you” and “a little” turn an order into a request.</td></tr>
          </tbody>
        </table>
        <p>Say “Sorry?” with your voice going up. If your voice goes down, it sounds like an apology, and the other person may not repeat anything. One “sorry” is enough. You have not done anything wrong.</p>
        <h2>If you still do not understand</h2>
        <ol>
          <li><b>Ask for different words.</b> “Could you say it another way?” or “Could you give me an example?”</li>
          <li><b>Ask to see it.</b> “Could you type that word for me?” Names, places and new words are often easier to read than to hear.</li>
          <li><b>Ask a yes-or-no question.</b> “I’m still a bit lost. Did she find a place or not?” The answer will be short.</li>
          <li><b>Decide if it matters.</b> If it was a small detail, say “It’s OK, please go on” and keep listening.</li>
        </ol>
        <p>Always check a time, a price, an address or a doctor’s instructions. Say them back: “So that’s Tuesday at 4:15, room 12. Is that right?”</p>
        <h2>If you already nodded and said yes</h2>
        <p>Many learners do this. You smile and say “yes, yes”, and then you hear “So what do you think?” Do not guess. Go back:</p>
        <ul>
          <li>“Actually, can we go back for a second? I didn’t follow the part about the contract.”</li>
          <li>“Sorry, I said yes too quickly. What’s happening on Friday?”</li>
          <li>“Sorry, I think I missed something. Could you say the last part again?”</li>
        </ul>
        <p>It feels awkward for a moment. Answering a question you did not understand feels worse.</p>
        <h2>When a whole group is talking</h2>
        <p>You cannot stop five people for every word. Wait for a short pause and check the subject, not the details: “Can I check something? Are we still talking about the trip?” If you do not want to interrupt, type the question in the chat. DunyaTalk rooms have a chat that everyone in the room can read, and a button to raise your hand. For more ways to join in, see <To slug="group-discussion-in-english">phrases for group discussions</To>.</p>
        <h2>A full example</h2>
        <div className="talk">
          <p><b>Jonas:</b> Sorry I’m late. My train was held up, and then I realized I’d left my charger at work.</p>
          <p><b>Mariam:</b> Sorry, your train was what?</p>
          <p><b>Jonas:</b> Held up. Delayed. We just sat there for half an hour.</p>
          <p><b>Mariam:</b> Oh, delayed! How annoying. And you left what at work?</p>
          <p><b>Jonas:</b> My phone charger. I’m at fifteen percent.</p>
          <p><b>Mariam:</b> Fifteen or fifty?</p>
          <p><b>Jonas:</b> Fifteen. One five. So if I disappear, that’s why.</p>
          <p><b>Mariam:</b> OK, got it. Then tell me the important stuff first!</p>
        </div>
        <p>Mariam asked three questions, and each one took a few words to answer. She also said “delayed” back to him, so Jonas knew she had understood.</p>
        <h2>Practice it: the cough game</h2>
        <p>The goal is to ask without stopping to think. You need a partner and five minutes. Partner A reads a line but coughs or hums instead of saying the words in brackets. Partner B listens without looking at this page and asks for exactly that part. A answers with only the missing words. Change roles after four lines.</p>
        <table>
          <thead><tr><th>A says</th><th>B asks</th></tr></thead>
          <tbody>
            <tr><td>I’m meeting [my cousin] at six.</td><td>Sorry, you’re meeting who?</td></tr>
            <tr><td>We moved here in [2019].</td><td>Sorry, you moved here when?</td></tr>
            <tr><td>I paid [eighty dollars] for the ticket.</td><td>Sorry, you paid how much?</td></tr>
            <tr><td>I grew up in [Izmir], by the sea.</td><td>Sorry, you grew up where?</td></tr>
            <tr><td>He has [four] brothers.</td><td>Sorry, he has how many?</td></tr>
            <tr><td>She was late because of [the snow].</td><td>Sorry, she was late because of what?</td></tr>
            <tr><td>You need to call [the bank].</td><td>Sorry, I need to call who?</td></tr>
            <tr><td>We’re going there by [boat].</td><td>Sorry, you’re going there how?</td></tr>
          </tbody>
        </table>
        <p>Next, make your own lines about your real life, so that your partner cannot guess the answer. If you are alone, play a short recording, stop it after one sentence and ask about one part of it out loud. Do ten sentences.</p>
        <h2>Use it with real people</h2>
        <p><Rooms>Join a voice room</Rooms> with one goal: ask three of these questions before you leave. You arrive muted, so you can listen first and then ask about something that was really said. If you are lost in every sentence, choose an easier level, and train your ear with <To slug="shadowing-technique">shadowing</To>.</p>
      </>
    ),
  },
  {
    slug: "introduce-yourself-in-english",
    title: "How to Introduce Yourself in English: Examples and Script",
    heading: "How to introduce yourself in English",
    description: "One self-introduction at three lengths, from 10 to 60 seconds, with a script to fill in, the questions people ask next and a 5-day practice plan.",
    updated: "2027-01-01",
    related: ["english-small-talk", "english-speaking-for-beginners", "talk-to-strangers-to-practice-english"],
    body: (
      <>
        <p>Say hello, say your name, give one or two facts that fit the situation, and finish with a question: “Hi, I’m Hana. I’m from Jordan, and I’m here to practice my English. How about you?” That takes less than ten seconds, and most of the time it is enough. When you have more time, add to it.</p>
        <h2>One introduction, three lengths</h2>
        <p>Read each one aloud.</p>
        <h3>10 seconds</h3>
        <blockquote>Hi, everyone. I’m Hana, from Amman, in Jordan. I’m here to practice my English. Where are you all from?</blockquote>
        <h3>30 seconds</h3>
        <blockquote>Hi, everyone. I’m Hana, from Amman, in Jordan. I work at the front desk of a small hotel, so I use English every day, but it’s always the same ten sentences. I’m here to talk about something other than room keys. In my free time I bake bread, and it’s finally beginning to look like bread. What do you all do?</blockquote>
        <h3>60 seconds</h3>
        <blockquote>Hi, everyone. I’m Hana, from Amman, in Jordan. I work at the front desk of a small hotel, so I use English every day, but it’s always the same ten sentences. Last month a guest asked me about the history of the city. In Arabic I can talk about it for an hour. In English all I could say was “It’s very old.” That’s why I’m here. I want to tell people a story, not just give them a room key. In my free time I bake bread, and it’s finally beginning to look like bread. I sometimes stop to look for a word, so please give me a second when that happens. Has anyone here been to Jordan?</blockquote>
        <table>
          <thead><tr><th>Length</th><th>Words</th><th>What is in it</th><th>When to use it</th></tr></thead>
          <tbody>
            <tr><td>10 seconds</td><td>About 20</td><td>Name, place, reason, question</td><td>You join a group or meet one new person</td></tr>
            <tr><td>30 seconds</td><td>About 60</td><td>The same, plus your work or studies and one interest</td><td>A class, a club, a first call with a partner</td></tr>
            <tr><td>60 seconds</td><td>About 120</td><td>The same, plus one short story and one thing people should know</td><td>Someone says “Tell us about yourself” and everyone gets a turn</td></tr>
          </tbody>
        </table>
        <p>The word counts are for a calm speed of about two words a second. If yours is much longer, cut a fact. Do not speak faster. With one person, say “Hi” and “Where are you from?” instead.</p>
        <h2>Write your own</h2>
        <p>Choose one sentence from each line and change the words in bold.</p>
        <ol>
          <li><b>Name:</b> “Hi, I’m <b>Hana</b>.” / “I’m <b>Mehmet</b>, but everyone calls me <b>Memo</b>.”</li>
          <li><b>Place:</b> “I’m from <b>Amman</b>.” / “I’m from <b>Peru</b>, but I live in <b>Madrid</b> now.”</li>
          <li><b>Work or study:</b> “I work in <b>a hotel</b>.” / “I’m studying <b>law</b>.” / “I’m looking for a job in <b>sales</b>.”</li>
          <li><b>Reason:</b> “I’m here because I want to <b>speak more</b>.”</li>
          <li><b>Interest:</b> “In my free time I <b>bake bread</b>.”</li>
          <li><b>Question:</b> “How about you?” / “What do you do?”</li>
        </ol>
        <p>For 10 seconds, use lines 1, 2, 4 and 6. For 30 seconds, use all six and add a detail to lines 3, 4 and 5. For 60 seconds, add a short story about something that really happened to you.</p>
        <p>In a conversation, the question at the end matters most, because it gives the other person something to say. When people in a class or a meeting take turns, you can stop after your facts.</p>
        <p>When the other person tells you their name, say “Nice to meet you, Leo.” If they say it first, say “Nice to meet you too.”</p>
        <h3>Make one fact specific</h3>
        <p>“I like music” is true for almost everyone, so it is hard to remember or ask about. A small, real detail helps.</p>
        <table>
          <thead><tr><th>Too general</th><th>Easier to ask about</th></tr></thead>
          <tbody>
            <tr><td>I like music.</td><td>I play the drums, and all my neighbors know it.</td></tr>
            <tr><td>I’m a student.</td><td>I’m studying to be a vet, and I’m a little afraid of horses.</td></tr>
          </tbody>
        </table>
        <h2>Prepare for the next question</h2>
        <p>It is easy to say your introduction well and then freeze at the first question. But you can guess many questions, because they come from what you said. Have two sentences ready for each fact.</p>
        <table>
          <thead><tr><th>You said</th><th>They may ask</th><th>You can answer</th></tr></thead>
          <tbody>
            <tr><td>I’m from Amman.</td><td>What’s it like there?</td><td>It’s big and busy, with a lot of hills. The food is great.</td></tr>
            <tr><td>I work at a hotel.</td><td>Do you like it?</td><td>Mostly, yes. I like the guests, but I don’t like the night shifts.</td></tr>
            <tr><td>I bake bread.</td><td>How did you get into that?</td><td>The bakery on my street closed. I missed the bread, so I tried to make it.</td></tr>
            <tr><td>I’m here to practice.</td><td>How long have you been learning English?</td><td>Since school, but I only started using it every day in this job.</td></tr>
          </tbody>
        </table>
        <p>“How did you get into that?” means “How did you start?”</p>
        <h2>Help people catch your name</h2>
        <p>You probably say your name fast, and the other person may be hearing it for the first time. A <Out href="https://www.cmu.edu/student-success/other-resources/handouts/lang-supp-pdfs/saying-your-name-clearly-new.pdf">handout from Carnegie Mellon University</Out> advises you to slow down, say each syllable clearly and pause between the parts of your name.</p>
        <p>If people still do not catch it, show them how it sounds: “It’s Joaquín. You say it wah-KEEN.” (The capitals show the strong part.)</p>
        <p>You do not need an English name. If someone says yours wrong and it matters to you, say it again slowly. In an online call, use the same name as your display name, so people can read it too.</p>
        <h2>Change it for the situation</h2>
        <ul>
          <li><b>A class:</b> “Hi, I’m Daniela. I’m in my second year of nursing school. I’m taking this class because most of my textbooks are in English, and I read them very slowly.”</li>
          <li><b>A new job:</b> “Hi, I don’t think we’ve met. I’m Hana. I started at the front desk on Monday.”</li>
          <li><b>A party:</b> “Hi, I’m Hana. I’m Leo’s neighbor. How do you know Leo?”</li>
          <li><b>A job interview:</b> there, “Tell me about yourself” is a question about your work. “I’ve worked at a hotel front desk for three years, and I’d like to move into event planning.”</li>
        </ul>
        <h2>Sentences to change</h2>
        <table>
          <thead><tr><th>Instead of</th><th>Say</th><th>Why</th></tr></thead>
          <tbody>
            <tr><td>Myself Ravi.</td><td>I’m Ravi.</td><td>You may hear the first one in South Asia. In other places it sounds like a mistake.</td></tr>
            <tr><td>Nice to meet you again.</td><td>Nice to see you again.</td><td>Use “meet” only the first time.</td></tr>
            <tr><td>I’m having two sisters.</td><td>I have two sisters.</td><td>Do not use “having” for people or things you have. “I’m having lunch” is fine, because that is an action.</td></tr>
            <tr><td>I’m interesting in films.</td><td>I’m interested in films.</td><td>Films are interesting, so you are interested in them.</td></tr>
            <tr><td>Sorry for my bad English.</td><td>I’m still learning, so please tell me if I’m not clear.</td><td>The first one is only an apology. The second one tells people how to help you.</td></tr>
          </tbody>
        </table>
        <h2>What to leave out with strangers</h2>
        <p>Online, a first name or a nickname is enough. Say “a small hotel”, not its name. Say your city, not your street. If you are under 18, your country is enough. Keep your full name, school, phone number and address to yourself. Here is more on <To slug="talk-to-strangers-to-practice-english">talking to strangers safely</To>.</p>
        <h2>A full example</h2>
        <p>Hana joins a voice room where two people are already talking.</p>
        <div className="talk">
          <p><b>Hana:</b> Hi, I’m Hana, from Jordan. I just joined. What are we talking about?</p>
          <p><b>Tomás:</b> Hi, Hana! I’m Tomás, and this is Mei. We’re talking about our first jobs. What do you do?</p>
          <p><b>Hana:</b> I work at the front desk of a small hotel. It’s mostly keys and taxis. What was your first job, Tomás?</p>
          <p><b>Tomás:</b> I sold ice cream on the beach.</p>
          <p><b>Hana:</b> That sounds fun! Did you eat a lot of it?</p>
          <p><b>Tomás:</b> For about a week. After that I couldn’t even look at it.</p>
          <p><b>Mei:</b> Hana, what’s the strangest thing a guest has ever asked you?</p>
          <p><b>Hana:</b> Let me think. One man asked me to make the birds outside stop singing.</p>
        </div>
        <p>Hana used the short version, and the hotel came out later, in an answer. An introduction only has to start the conversation. For what comes after it, see <To slug="english-small-talk">small talk questions and answers</To>.</p>
        <h2>A 5-day plan</h2>
        <p>You need about 10 minutes a day. Learn the order of your facts, not every word. If you learn it like a poem, one forgotten word can stop you.</p>
        <table>
          <thead><tr><th>Day</th><th>What to do</th><th>You are done when</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>Write your 30-second version. Say it aloud with a timer.</td><td>It takes between 25 and 35 seconds.</td></tr>
            <tr><td>2</td><td>Cut it to 10 seconds. Do not write this one.</td><td>You have said it three times without looking.</td></tr>
            <tr><td>3</td><td>Write one likely question for each fact. Answer them aloud.</td><td>You have two sentences for each question.</td></tr>
            <tr><td>4</td><td>Add a short story to make the 60-second version. Record it.</td><td>You have listened once and can hear your name clearly.</td></tr>
            <tr><td>5</td><td>Introduce yourself to a real person.</td><td>You have asked one question about something they said.</td></tr>
          </tbody>
        </table>
        <p>For day 5, <Rooms>join a voice room</Rooms>. You arrive muted, so listen first, then unmute in a pause or raise your hand. Every new room is another chance to say the same few sentences, and they should start to feel easier.</p>
      </>
    ),
  },
  {
    slug: "english-conversation-topics",
    title: "100 English Conversation Topics and Questions by Level",
    heading: "100 English conversation questions, from beginner to advanced",
    description: "100 questions for English speaking practice, sorted by level and topic, with tips for keeping the conversation going.",
    updated: "2026-12-29",
    related: ["english-small-talk", "group-discussion-in-english", "ielts-speaking-practice"],
    body: (
      <>
        <p>Choose one topic, not twenty questions. A good conversation follows the answer. After each question, ask “Why?”, “When was that?” or “What happened then?” before you move on.</p>
        <h2>Beginner</h2>
        <h3>Daily life</h3>
        <ol>
          <li>What time do you get up?</li><li>What do you eat for breakfast?</li><li>How do you go to work or school?</li><li>What do you do in the evening?</li><li>Which day of the week do you like best?</li><li>What did you do yesterday?</li><li>What are you going to do tomorrow?</li>
        </ol>
        <h3>Family and home</h3>
        <ol start={8}>
          <li>Who do you live with?</li><li>Do you have brothers or sisters?</li><li>What is your home like?</li><li>What is your favorite room, and why?</li><li>Do you have a pet, or would you like one?</li><li>Who cooks in your family?</li>
        </ol>
        <h3>Food</h3>
        <ol start={14}>
          <li>What food is your country famous for?</li><li>What can you cook?</li><li>Do you prefer tea or coffee?</li><li>What food do you not like?</li><li>Where do you like to eat with friends?</li><li>What did you love to eat as a child?</li>
        </ol>
        <h3>Free time</h3>
        <ol start={20}>
          <li>What do you do on weekends?</li><li>What music do you listen to?</li><li>Do you play a sport?</li><li>What was the last film you watched?</li><li>Do you like to stay home or go out?</li><li>What new hobby would you like to try?</li>
        </ol>
        <h3>My town</h3>
        <ol start={26}>
          <li>Where are you from?</li><li>What is the weather like there now?</li><li>What should a visitor see?</li><li>Is it noisy or quiet where you live?</li><li>What is missing in your town?</li><li>Would you like to live somewhere else?</li><li>What is the best season there?</li><li>How has your town changed?</li>
        </ol>
        <h2>Intermediate</h2>
        <h3>Travel</h3>
        <ol start={34}>
          <li>What is the best trip you have ever taken?</li><li>Do you plan a trip carefully or decide on the way?</li><li>What went wrong on a journey, and how did you solve it?</li><li>Would you travel alone?</li><li>What do tourists get wrong about your country?</li><li>Which place disappointed you?</li><li>What do you always pack?</li>
        </ol>
        <h3>Work and study</h3>
        <ol start={41}>
          <li>How did you choose your job or subject?</li><li>What would you change about it?</li><li>What makes a good boss or teacher?</li><li>Do you work better alone or in a team?</li><li>What job would you never do?</li><li>What was the hardest thing you had to learn?</li><li>Would you like to work for yourself?</li>
        </ol>
        <h3>Technology</h3>
        <ol start={48}>
          <li>Which app do you use most, and is that good?</li><li>Could you live for a week without your phone?</li><li>What technology did you stop using?</li><li>When should children get a phone?</li><li>Do you trust reviews on the internet?</li><li>What would you never let a computer decide for you?</li>
        </ol>
        <h3>People and friendship</h3>
        <ol start={54}>
          <li>How did you meet your best friend?</li><li>What makes you trust somebody?</li><li>Is it harder to make friends as an adult?</li><li>What is the best advice you ever got?</li><li>How do you say sorry in your culture?</li><li>Who do you call when you have good news?</li><li>Have you ever changed your mind about a person?</li>
        </ol>
        <h3>Stories</h3>
        <ol start={61}>
          <li>Tell us about a time you were lost.</li><li>What is the funniest misunderstanding you have had in another language?</li><li>What did you believe as a child that was not true?</li><li>What small thing made you happy this week?</li><li>What would you do with one free month?</li><li>Which day of your life would you repeat?</li><li>What is something you are proud of?</li>
        </ol>
        <h2>Advanced</h2>
        <h3>Society</h3>
        <ol start={68}>
          <li>Should public transport be free?</li><li>What does a city owe to people who cannot afford to live in it?</li><li>Is it fair that some jobs pay a hundred times more than others?</li><li>Which law would you change first?</li><li>Do traditions hold a society together or hold it back?</li><li>Is tourism good for the places it visits?</li><li>What should schools stop teaching?</li>
        </ol>
        <h3>Ethics</h3>
        <ol start={75}>
          <li>Is it ever right to lie to a friend?</li><li>Would you report a colleague who steals small things?</li><li>Should a person be judged by old mistakes online?</li><li>If you found a wallet with no name in it, what would you do?</li><li>Do we have a duty to help strangers?</li><li>Is it wrong to be rich while others are poor?</li>
        </ol>
        <h3>Language and identity</h3>
        <ol start={81}>
          <li>Are you a different person in another language?</li><li>What can you say in your language that you cannot say in English?</li><li>Should everyone in the world learn the same second language?</li><li>What happens to a culture when its language disappears?</li><li>Is it a compliment to be told you have no accent?</li><li>Who does English belong to today?</li>
        </ol>
        <h3>The future</h3>
        <ol start={87}>
          <li>Which jobs will still need people in fifty years?</li><li>Would you want to live to 150?</li><li>What will our grandchildren criticize us for?</li><li>Will people read books in a hundred years?</li><li>Would you move to another planet?</li><li>What do you hope never changes?</li>
        </ol>
        <h3>Hard choices</h3>
        <ol start={93}>
          <li>A job you love with low pay, or one you dislike with high pay?</li><li>Honesty or kindness, if you can only have one?</li><li>Would you want to know the future?</li><li>One close friend or many good ones?</li><li>Would you give up your native language to speak ten others perfectly?</li><li>Is it better to regret something you did or something you did not do?</li><li>Would you rather be right or be liked?</li><li>If money did not matter, what would you do on Monday?</li>
        </ol>
        <h2>How to use the list with a group</h2>
        <ul>
          <li>Let one person choose the question and answer last.</li>
          <li>Give everyone one minute before the discussion opens.</li>
          <li>Ask the quiet person for an opinion, and accept “pass” as an answer.</li>
        </ul>
        <p>Do you want people to try them with? <Rooms>Open a voice room</Rooms> and put the topic in its name, so others know what the talk is about before they join.</p>
      </>
    ),
  },
  {
    slug: "english-small-talk",
    title: "English Small Talk: Questions, Answers and Phrases",
    heading: "English small talk: questions, answers and phrases",
    description: "How to start, continue and end small talk in English, with example questions, natural answers and a full sample conversation.",
    updated: "2027-01-01",
    related: ["english-conversation-topics", "talk-to-strangers-to-practice-english", "english-speaking-for-beginners"],
    body: (
      <>
        <p>Small talk is short, friendly conversation about light subjects. Its purpose is not information. It says “I am friendly, and it is safe to talk to me.” That is why a simple answer is fine, but a one-word answer feels cold.</p>
        <h2>The rule that makes it work</h2>
        <p>Answer, add one detail, then ask something back.</p>
        <ul>
          <li><b>Too short:</b> “How was your weekend?” “Good.”</li>
          <li><b>Better:</b> “Good, thanks. I finally cleaned the balcony. How about yours?”</li>
        </ul>
        <p>The detail gives the other person something to ask about. Without it, the conversation has nowhere to go.</p>
        <h2>Questions and natural answers</h2>
        <table>
          <thead><tr><th>Question</th><th>An answer that continues the talk</th></tr></thead>
          <tbody>
            <tr><td>How’s it going?</td><td>Not bad, thanks. Busy week. You?</td></tr>
            <tr><td>Have you been here before?</td><td>No, it’s my first time. Do you come here often?</td></tr>
            <tr><td>Any plans for the weekend?</td><td>Nothing big. I might visit my sister. What about you?</td></tr>
            <tr><td>What do you do?</td><td>I work in a pharmacy. It’s a lot of talking, actually. And you?</td></tr>
            <tr><td>How’s the weather there?</td><td>Hot! It’s 40 degrees today. Is it cold where you are?</td></tr>
            <tr><td>How do you know Maria?</td><td>We studied together. Have you known her long?</td></tr>
          </tbody>
        </table>
        <p>“How are you?” is usually a greeting. “Good, thanks, and you?” is the normal reply, even on an average day.</p>
        <h2>Safe subjects and risky ones</h2>
        <p><b>Usually safe:</b> weather, food, travel, weekend plans, films, sport, the place you are in, what you are learning.</p>
        <p><b>Wait until you know the person:</b> salary, age, religion, politics, body and weight, why someone is not married or has no children. In some countries these are ordinary questions. In many English-speaking places they feel too personal.</p>
        <h2>Showing that you are listening</h2>
        <ul>
          <li>“Oh really?” and “No way!” for surprise</li>
          <li>“That sounds fun.” and “That sounds hard.”</li>
          <li>“Same here.” or “Me neither.” when it is also true for you</li>
          <li>“How did that go?” to hear more</li>
        </ul>
        <h2>Ending politely</h2>
        <ul>
          <li>“Well, I should get going. It was nice talking to you.”</li>
          <li>“I’ll let you get back to work.”</li>
          <li>“I have to run, but let’s talk again soon.”</li>
        </ul>
        <h2>A full example</h2>
        <div className="talk">
          <p><b>Omar:</b> Hi, I don’t think we’ve met. I’m Omar.</p>
          <p><b>Elif:</b> Hi Omar, I’m Elif. Nice to meet you. Where are you calling from?</p>
          <p><b>Omar:</b> Cairo. It’s almost midnight here, so I’m on my third tea. You?</p>
          <p><b>Elif:</b> Izmir. Third tea? How do you sleep?</p>
          <p><b>Omar:</b> I don’t! Is tea a big thing in Turkey too?</p>
          <p><b>Elif:</b> Oh, huge. My grandmother drinks about ten glasses a day.</p>
          <p><b>Omar:</b> She wins. Well, I should try to sleep. It was nice talking to you.</p>
          <p><b>Elif:</b> You too. Good luck with that!</p>
        </div>
        <p>Neither of them said anything clever. They noticed a detail, the tea, and stayed with it. You can also prepare a detail about yourself: see <To slug="introduce-yourself-in-english">how to introduce yourself</To>.</p>
        <h2>Practice</h2>
        <p>Do three openings this week with three different people. The start of a conversation in a <Rooms>voice room</Rooms> is small talk every time, so it is a quick way to repeat it.</p>
      </>
    ),
  },
  {
    slug: "english-speaking-partner",
    title: "How to Find an English Speaking Partner Online for Free",
    heading: "How to find an English speaking partner for free",
    description: "Where to find an English speaking partner, a message you can copy, how to run the first call, and how to keep a partner for months.",
    updated: "2027-01-02",
    related: ["language-exchange", "practice-english-speaking-online-free", "talk-to-strangers-to-practice-english"],
    body: (
      <>
        <p>Finding someone is the easy part. Most partnerships end after one or two calls because nobody decided when, how long or about what. This guide covers both parts.</p>
        <h2>Do you need a native speaker?</h2>
        <p>No. Another learner at your level is often a better partner: they are free at the same times, they need the practice too, and nobody feels like the teacher. A native speaker is useful for natural phrases, but many are not trained to explain their own grammar.</p>
        <h2>Where to look</h2>
        <ul>
          <li><b>People you already know.</b> A classmate or colleague who also wants to improve is the most reliable partner.</li>
          <li><b>Voice rooms.</b> Talk to several people, notice who is easy to talk to, then follow them. You hear each other before you agree to anything.</li>
          <li><b>Language exchange sites.</b> Best if somebody is learning your language. See <To slug="language-exchange">how a language exchange works</To>.</li>
          <li><b>People taking the same exam.</b> If you are preparing for IELTS, ask in your study group, or open a voice room with “IELTS” in its name. You can take turns being the examiner in a <To slug="ielts-speaking-practice">timed mock test</To>.</li>
          <li><b>Local groups.</b> Libraries, universities and cafés in many cities run free conversation evenings.</li>
        </ul>
        <h2>A first message you can copy</h2>
        <blockquote>Hi! I enjoyed our talk about films today. I’m looking for a regular speaking partner: 25 minutes, twice a week, in the evening Pakistan time. My level is intermediate. Would you like to try one call this week and see if it works?</blockquote>
        <p>It works because it is specific. The person knows the time, the length and that they can say no after one call.</p>
        <h2>The first call</h2>
        <ol>
          <li><b>5 minutes:</b> <To slug="english-small-talk">small talk</To>. If you have never talked before, start with a <To slug="introduce-yourself-in-english">30-second introduction</To> each.</li>
          <li><b>15 minutes:</b> one topic you both chose before. <To slug="english-conversation-topics">These questions</To> can help.</li>
          <li><b>3 minutes:</b> each person gives one correction and says one thing that was good.</li>
          <li><b>2 minutes:</b> fix the next time before you hang up.</li>
        </ol>
        <h2>How to keep a partner</h2>
        <ul>
          <li>Same day, same time. A habit needs no messages.</li>
          <li>Short is better. A call of 25 minutes that happens beats an hour that gets cancelled.</li>
          <li>Agree on corrections: during the talk, or only at the end.</li>
          <li>Have two partners. One of them will be busy this week.</li>
        </ul>
        <h2>When to stop</h2>
        <p>Leave if the person only wants to flirt, asks for money or photos, or speaks nearly all the time. “Thanks, but this isn’t what I’m looking for” is enough. You can block people who do not accept it.</p>
        <h2>Finding a partner on DunyaTalk</h2>
        <p><Rooms>Join a room</Rooms> at your level and follow the people you enjoy talking to. When they follow you back, you can send each other private messages and agree on a time. Then open your own room, set the number of seats to two and share the link.</p>
      </>
    ),
  },
  {
    slug: "improve-english-speaking-skills",
    title: "How to Improve English Speaking Skills at Home: 30-Day Plan",
    heading: "How to improve your English speaking skills at home",
    description: "A free 30-day plan to improve your English speaking at home: what to do each week, what to skip, and how to measure progress.",
    updated: "2027-01-02",
    related: ["practice-english-speaking-alone", "shadowing-technique", "practice-english-speaking-online-free"],
    body: (
      <>
        <p>Thirty days will not make you fluent, whatever the videos promise. They can make you noticeably quicker and less afraid, if you speak on most of those days. This plan needs about 20 minutes a day and no money.</p>
        <h2>What speaking is made of</h2>
        <ul>
          <li><b>Fluency:</b> speaking without long stops.</li>
          <li><b>Vocabulary:</b> having the word when you need it.</li>
          <li><b>Pronunciation:</b> being understood the first time.</li>
          <li><b>Interaction:</b> reacting, asking and taking turns.</li>
        </ul>
        <p>Grammar supports all four, but doing more grammar exercises does not train any of them on its own.</p>
        <h2>Before day 1</h2>
        <p>Record yourself for two minutes: who you are, what you do, what you did last weekend. Save it and do not listen yet.</p>
        <h2>Week 1: get your mouth moving</h2>
        <ul>
          <li>Speak for five minutes a day about your day. Do not stop to correct.</li>
          <li><To slug="shadowing-technique">Shadow</To> one short recording for ten minutes.</li>
          <li>Write down three words a day that you wanted and did not have.</li>
        </ul>
        <h2>Week 2: speak in pieces, not words</h2>
        <p>Fluent speakers use ready-made pieces. Learn five a day inside a sentence that is true for you.</p>
        <ul>
          <li>“I’m not sure, but I think…”</li>
          <li>“The thing is…”</li>
          <li>“It depends on…”</li>
          <li>“I used to…, but now I…”</li>
          <li>“What I mean is…”</li>
        </ul>
        <p>Use at least two of them when you talk about your day.</p>
        <h2>Week 3: add people</h2>
        <ul>
          <li>Have three conversations of 15 to 20 minutes this week, with a friend, a partner or in a <Rooms>voice room</Rooms>.</li>
          <li>Prepare one topic and three questions for each.</li>
          <li>Afterwards, look up two things you could not say, and say them aloud three times.</li>
        </ul>
        <h2>Week 4: make it harder</h2>
        <ul>
          <li>Explain something you know well, such as your job or a recipe, to someone who knows nothing about it.</li>
          <li>Give an opinion and two reasons. Then argue for the other side.</li>
          <li>Tell one story three times, to different people.</li>
        </ul>
        <h2>Day 30: compare</h2>
        <p>Record the same two minutes again. Now listen to both. Count the long pauses. Count the sentences you left unfinished. These numbers tell you more than the feeling that you are “still not good”.</p>
        <h2>What you can skip</h2>
        <ul>
          <li>Long lists of rare words</li>
          <li>Trying to remove your accent</li>
          <li>Watching videos about speaking in place of speaking</li>
        </ul>
        <h2>After the 30 days</h2>
        <p>Keep the two parts that helped most and drop the rest. For most people that means one short daily exercise and two conversations a week. If you are taking IELTS, this <To slug="ielts-speaking-practice">7-day speaking plan</To> gets you used to the timing of the test.</p>
      </>
    ),
  },
  {
    slug: "shadowing-technique",
    title: "Shadowing Technique for English: How to Do It Step by Step",
    heading: "The shadowing technique for English, step by step",
    description: "What shadowing is, how to do it in six steps, how to choose the right audio, and what research says it does and does not improve.",
    updated: "2026-12-29",
    related: ["practice-english-speaking-alone", "improve-english-speaking-skills", "scared-to-speak-english"],
    body: (
      <>
        <p>Shadowing means listening to someone speak and repeating the words almost at the same time, like a shadow that follows a moment behind. You do not wait for the end of the sentence. That makes it different from “listen and repeat”.</p>
        <h2>What it helps, honestly</h2>
        <p>Research supports shadowing most clearly for <b>listening</b>: it helps learners catch and recognize words in fast speech, and lower-level learners seem to gain most. Yo Hamada’s <Out href="https://journals.sagepub.com/doi/10.1177/0033688218771380">overview of shadowing</Out> also describes benefits for pronunciation teaching. Results for rhythm and fluency are encouraging, while the evidence for single sounds is mixed. It is a good exercise, not a magic one, and it does not replace conversation.</p>
        <h2>Choose the right audio</h2>
        <ul>
          <li><b>Short:</b> 30 to 60 seconds.</li>
          <li><b>Easy:</b> you understand nearly all of it when you read the text.</li>
          <li><b>With a transcript,</b> so you can check what was said.</li>
          <li><b>One clear speaker,</b> without music. Interviews and slow news are better than action films.</li>
        </ul>
        <h2>Six steps</h2>
        <ol>
          <li><b>Listen</b> twice without speaking. What is it about?</li>
          <li><b>Read</b> the transcript and look up unknown words.</li>
          <li><b>Mumble.</b> Play it and follow quietly. Do not worry about every word.</li>
          <li><b>Speak with the text</b> in front of you, matching the speed and the pauses.</li>
          <li><b>Speak without the text.</b> When you get lost, stay silent for a moment and jump back in.</li>
          <li><b>Record</b> one round and compare. Choose one line to improve and repeat that line five times.</li>
        </ol>
        <p>Ten minutes is enough. Use the same recording for three or four days before you change it.</p>
        <h2>What to copy</h2>
        <p>Listen for the music of the sentence more than for single letters. In “I’m going to the shop”, the strong words are <b>going</b> and <b>shop</b>. The words “to the” almost disappear. Copy that difference and you will be easier to understand.</p>
        <h2>Common problems</h2>
        <ul>
          <li><b>It is too fast.</b> Set the player to 0.75 speed, or choose easier audio.</li>
          <li><b>I repeat but understand nothing.</b> Go back to step 2. Copying sounds without meaning helps much less.</li>
          <li><b>I feel silly.</b> Use headphones and walk. You will look like someone on the phone.</li>
        </ul>
        <h2>Use it in real talk</h2>
        <p>After a week, take two sentences you shadowed and use them with a person. Say them in a <Rooms>live voice room</Rooms> or to a friend. A phrase becomes yours when you have used it for something you wanted to say.</p>
      </>
    ),
  },
  {
    slug: "ielts-speaking-practice",
    title: "IELTS Speaking Practice Online Free: Format, Questions, Plan",
    heading: "IELTS speaking practice you can do for free",
    description: "Practice questions for all three parts of IELTS Speaking, a Part 2 answer with the notes behind it, a 7-day plan and a checklist for your recordings.",
    updated: "2026-12-29",
    related: ["english-conversation-topics", "english-speaking-partner", "improve-english-speaking-skills"],
    body: (
      <>
        <p>You can prepare for IELTS Speaking without paying anyone. Answer practice questions out loud, record yourself, and do a timed mock test with a partner. This page gives you the questions, example answers and a 7-day plan.</p>
        <h2>The three parts</h2>
        <p>The test is a conversation of 11 to 14 minutes with an examiner. It is the same for Academic and General Training.</p>
        <table>
          <thead><tr><th>Part</th><th>Time</th><th>What happens</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>4 to 5 minutes</td><td>Questions about you: home, family, work, study, interests</td></tr>
            <tr><td>2</td><td>3 to 4 minutes</td><td>A card with a topic. One minute to prepare, then you speak for one to two minutes. The examiner may ask a short question or two at the end</td></tr>
            <tr><td>3</td><td>4 to 5 minutes</td><td>A deeper discussion connected to the Part 2 topic</td></tr>
          </tbody>
        </table>
        <p>The examiner is a real person. You meet face to face or <Out href="https://takeielts.britishcouncil.org/what-is-ielts/how-it-works/test-format/speaking">by video call</Out>, depending on where and how you take the test, and the test is recorded.</p>
        <h2>How it is scored</h2>
        <p>Four things <Out href="https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail">count equally</Out>: fluency and coherence, vocabulary (called lexical resource), the range and accuracy of your grammar, and pronunciation. Your opinions are not scored, and you do not need a British or American accent. Check the <Out href="https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-speaking">official format page</Out> before your test.</p>
        <h2>Practice questions and example answers</h2>
        <p>We wrote these for practice. Real cards use everyday topics like these, but do not expect the same ones.</p>
        <h3>Part 1</h3>
        <ol>
          <li>Do you live in a house or an apartment? What do you like about it?</li>
          <li>How often do you cook?</li>
          <li>What kind of weather do you prefer?</li>
          <li>Did you enjoy school as a child?</li>
          <li>Is there a park near your home?</li>
          <li>Do you prefer calls or text messages?</li>
          <li>What do you do on your way to work or school?</li>
          <li>When did you last buy new clothes?</li>
        </ol>
        <p>Aim for two or three sentences: the answer, a reason and a small example.</p>
        <ul>
          <li><b>Too short:</b> “How often do you cook?” “Sometimes.”</li>
          <li><b>Better:</b> “Most evenings, actually. I share an apartment with two friends, and I’m the only one who can cook. It’s usually something quick, like lentils and rice.”</li>
        </ul>
        <h3>Part 2</h3>
        <ul>
          <li><b>A skill:</b> Describe something practical that another person taught you. You should say what it was, how they taught you, how long it took, and explain why it was important to you.</li>
          <li><b>A place:</b> Describe a spot in your town where you like to spend an hour on your own. You should say where it is, how you found it, what you do there, and explain why you like being there alone.</li>
          <li><b>A meal:</b> Describe a meal you remember well. You should say when it was, who was there, what you ate, and explain why you still remember it.</li>
          <li><b>A problem:</b> Describe a small problem at home that you managed to solve. You should say what the problem was, how you noticed it, what you tried, and explain how you felt when it was solved.</li>
          <li><b>Advice:</b> Describe some good advice you received. You should say who gave it to you, why you needed it, what you did, and explain why it was good advice.</li>
        </ul>
        <p>In your minute of preparation, write key words and not sentences. Here is the skill card.</p>
        <p><b>The notes:</b> fix bikes / uncle’s shop, tire story / 2 months, brakes / not afraid to try</p>
        <blockquote>
          <p>I’d like to talk about fixing bikes. I learned how when I was about fifteen, and it wasn’t really planned. My uncle has a small repair shop, and one summer his assistant left, so he asked me to help.</p>
          <p>At first I just cleaned parts and handed him tools. He didn’t explain much. He just said, “Watch my hands.” So I watched, and after a week or so he gave me an old bike and told me to change the tire on my own. It took me nearly an hour, and then I found out I’d put it on backward. He thought that was very funny.</p>
          <p>It was about two months before I could do the basic jobs without asking him. Brakes were the hardest part, because if you get them wrong, somebody can get hurt.</p>
          <p>Why was it important to me? Well, partly it’s practical. I ride to college every day, and I haven’t paid for a repair in years. But the bigger reason is that it changed how I feel about problems. Before that summer, if something broke, I waited for an adult. Now I think, OK, let me open it up and take a look. Last year I even fixed our washing machine. Well, my brother helped a bit. So the skill was fixing bikes, but what I really learned was not to be afraid to try.</p>
        </blockquote>
        <p>Read it aloud with a timer. At about 120 words a minute it takes a little under two minutes. Notice what it does:</p>
        <ul>
          <li><b>It follows the card.</b> Each note answers one point on the card, in the same order.</li>
          <li><b>It tells one small story.</b> The tire story takes about twenty seconds and needs only easy words.</li>
          <li><b>It mixes tenses for a reason:</b> “I watched” for the story, “I’d put it on backward” for something earlier, “I haven’t paid for a repair in years” for the time up to now.</li>
          <li><b>It corrects itself and moves on:</b> “Well, my brother helped a bit.”</li>
        </ul>
        <p>Do not learn it by heart. Write four notes of your own for the same card.</p>
        <h3>Part 3</h3>
        <p><b>After the skill card:</b></p>
        <ul>
          <li>Why do some adults stop learning new things?</li>
          <li>Is practical knowledge valued enough in your country?</li>
          <li>How might the way people learn change in the future?</li>
        </ul>
        <p><b>After the place card:</b></p>
        <ul>
          <li>Do people in cities have enough places to relax?</li>
          <li>Why do some people find it hard to do nothing?</li>
          <li>Will people have more free time in the future, or less?</li>
        </ul>
        <p>Give an opinion, a reason, an example, and then another side. For the first question:</p>
        <blockquote>I think it’s mostly about time. Once people have a job and children, learning feels like a luxury. For example, my mother always wanted to learn to drive, but for years something else came first. On the other hand, some people have plenty of time and still avoid it, probably because nobody enjoys being a beginner again.</blockquote>
        <h2>If you do not understand a question</h2>
        <p>Ask. IDP, one of the organizations that run IELTS, says <Out href="https://ielts.idp.com/prepare/article-how-to-answer-all-questions-in-ielts-speaking">you can ask the examiner to repeat a question</Out>. “Sorry, could you say that again, please?” is enough. Do it when you need it, not every time.</p>
        <h2>A 7-day plan</h2>
        <p>One week will not change your level of English. It gets you used to the timing and shows you what to work on.</p>
        <table>
          <thead><tr><th>Day</th><th>What to do</th><th>Minutes</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>Record a first test alone: all eight Part 1 questions, the place card and its Part 3 questions. Do not listen yet</td><td>15</td></tr>
            <tr><td>2</td><td>Part 1: answer ten questions from our topic list, two or three sentences each. Then do them again with new examples</td><td>10</td></tr>
            <tr><td>3</td><td>Part 2: the meal card three times, with one minute for notes before the first try only</td><td>10</td></tr>
            <tr><td>4</td><td>Part 2: the skill card and the problem card, once each, recorded. Listen to one of them</td><td>10</td></tr>
            <tr><td>5</td><td>Part 3: the three questions after the skill card. Then answer them again with a different opinion or example</td><td>10</td></tr>
            <tr><td>6</td><td>A full mock test with a partner: eight new questions from the topic list for Part 1, then the advice card. No partner? Record it alone</td><td>30</td></tr>
            <tr><td>7</td><td>Listen to day 1 and day 6 with the checklist below. Choose one thing to work on next week</td><td>30</td></tr>
          </tbody>
        </table>
        <p>For days 2 and 6, use the beginner questions in <To slug="english-conversation-topics">100 English conversation questions</To>. If you have more than a week, repeat the plan with other cards. IELTS publishes <Out href="https://ielts.org/cdn/ielts-downloadable-assets/ielts-sample-tests/ielts-speaking-sample-tasks-2023.pdf">official sample tasks</Out> (PDF).</p>
        <h2>Run a mock test with a partner</h2>
        <ol>
          <li>One person is the examiner, who only asks questions and watches the clock. Record it on a phone, but only if everyone in the room agrees.</li>
          <li>Keep each part to its real length. If answers run out early, the examiner asks “Why?” or “Can you give an example?” until the time is up.</li>
          <li>For Part 3, the examiner makes up questions about the card. These beginnings fit most topics: “Why do some people…?”, “Is it better to…?” and “How might this change…?”</li>
          <li>Do all three parts without stopping for corrections.</li>
          <li>Change roles.</li>
        </ol>
        <p>A partner cannot give you a reliable band score.</p>
        <h2>A checklist for your recording</h2>
        <table>
          <thead><tr><th>What is scored</th><th>Ask yourself</th></tr></thead>
          <tbody>
            <tr><td>Fluency and coherence</td><td>How long did I speak in Part 2? How many times did I stop and start a sentence again?</td></tr>
            <tr><td>Vocabulary</td><td>Which word did I use too often? When a word was missing, did I explain it another way?</td></tr>
            <tr><td>Grammar</td><td>Did I join ideas with “because”, “if” and “which”, or were all my sentences short? Which mistake did I make more than once?</td></tr>
            <tr><td>Pronunciation</td><td>Play 30 seconds for a friend. Which words did they not catch?</td></tr>
          </tbody>
        </table>
        <p>Then compare what you heard with the <Out href="https://ielts.org/cdn/ielts-downloadable-assets/ielts-guidance-and-support/ielts-guides/ielts-speaking-band-descriptors.pdf">official band descriptors</Out> (PDF).</p>
        <h2>Habits that cost marks</h2>
        <ul>
          <li><b>Memorized answers.</b> Examiners recognize them, and they rarely fit the question.</li>
          <li><b>Rare words used wrongly.</b> A simple word in the right place is better.</li>
        </ul>
        <h2>Find someone to practice with</h2>
        <p>Create a <Rooms>DunyaTalk room</Rooms> called “IELTS Part 2 practice”, set two to four seats, and take turns. No partner yet? Read <To slug="english-speaking-partner">how to find an English speaking partner</To>, or start with <To slug="practice-english-speaking-alone">exercises you can do alone</To>.</p>
        <p className="meta">DunyaTalk is not connected to IELTS or its owners.</p>
      </>
    ),
  },
  {
    slug: "group-discussion-in-english",
    title: "Group Discussion in English: Phrases, Topics and Rules",
    heading: "Group discussion in English: phrases, topics and how to join in",
    description: "Useful phrases for group discussions in English, 20 topics, how to join when others talk fast, and how to lead a good discussion.",
    updated: "2027-01-02",
    related: ["english-conversation-topics", "english-small-talk", "scared-to-speak-english"],
    body: (
      <>
        <p>In a group, the hard part is often not the English. It is the timing. By the time your sentence is ready, somebody else is speaking. The answer is to have short phrases that win you the turn, and to think of the rest while you say them.</p>
        <h2>Phrases by purpose</h2>
        <table>
          <thead><tr><th>You want to</th><th>Say</th></tr></thead>
          <tbody>
            <tr><td>Start</td><td>Shall we begin? The question is whether…</td></tr>
            <tr><td>Come in</td><td>Can I add something here?</td></tr>
            <tr><td>Agree</td><td>That’s a good point, and I’d add that…</td></tr>
            <tr><td>Disagree politely</td><td>I see it a little differently.</td></tr>
            <tr><td>Partly agree</td><td>That’s true for cities, but in villages…</td></tr>
            <tr><td>Ask for a reason</td><td>What makes you think so?</td></tr>
            <tr><td>Check</td><td>Do you mean that…?</td></tr>
            <tr><td>Stop an interruption</td><td>Let me just finish this point.</td></tr>
            <tr><td>Bring someone in</td><td>Lucía, what do you think?</td></tr>
            <tr><td>Finish</td><td>So we agree that…, but we still differ on…</td></tr>
          </tbody>
        </table>
        <h2>How to join when everyone is fast</h2>
        <ol>
          <li>Speak early. A short comment in the first two minutes makes the second one easier.</li>
          <li>Start with the last speaker’s idea: “You said phones are the problem. I think…”</li>
          <li>Say your point first and the reason after. If you are interrupted, the point is already out.</li>
          <li>Ask a question if you have no opinion. It counts as taking part.</li>
          <li>If you get lost, wait for a pause and check the subject: “Are we still talking about rent?” There are more questions like this in <To slug="what-to-say-when-you-dont-understand">what to say when you don’t understand</To>.</li>
        </ol>
        <h2>20 topics</h2>
        <h3>Easier</h3>
        <ol>
          <li>Living in a city or in a village</li><li>Learning online or in a classroom</li><li>Should homework be banned?</li><li>Is it better to rent or to buy a home?</li><li>Do we need to travel to understand other cultures?</li><li>Are school uniforms a good idea?</li><li>Cooking at home or eating out</li><li>Should zoos exist?</li><li>Is social media good for friendship?</li><li>Working from home</li>
        </ol>
        <h3>Harder</h3>
        <ol start={11}>
          <li>Should voting be required by law?</li><li>Will artificial intelligence create more jobs than it ends?</li><li>Who should pay for university?</li><li>A four-day working week</li><li>Should cars be banned from city centers?</li><li>Is it right to keep every child in school until 18?</li><li>Privacy or security, which matters more?</li><li>Can advertising to children be fair?</li><li>Should rich countries accept more climate migrants?</li><li>Does competition bring out the best in people?</li>
        </ol>
        <h2>If a group discussion is part of an exam or interview</h2>
        <ul>
          <li>Assessors usually watch how you listen as well as how you talk.</li>
          <li>Speaking most is not winning. Helping the group reach an answer looks better.</li>
          <li>Use names, build on what others said, and offer to summarize at the end.</li>
        </ul>
        <h2>How to lead one</h2>
        <p>Four to six people is a comfortable size. Tell them the topic before the start. If they do not know each other, begin with a <To slug="introduce-yourself-in-english">10-second introduction</To> from everyone. Then give each person one minute to open, and let the talk run. Stop five minutes before the end so that everyone can say what they changed their mind about.</p>
        <p>To practice with others, <Rooms>create a voice room</Rooms> and write the topic in its name. As the host you can mute background noise, and people can raise a hand when they want to speak.</p>
      </>
    ),
  },
  {
    slug: "english-speaking-for-beginners",
    title: "English Speaking Practice for Beginners: First Sentences",
    heading: "English speaking practice for beginners",
    description: "Your first English sentences, seven common questions with answers, two short conversations, six mistakes to fix and a 7-day plan of 10 minutes a day.",
    updated: "2027-01-01",
    related: ["english-small-talk", "practice-english-speaking-alone", "scared-to-speak-english"],
    body: (
      <>
        <p>You can start speaking English with very little: five sentences about yourself, answers to seven common questions, and a few sentences that ask for help. That is enough for a short first conversation. All of them are on this page, with a 7-day plan at the end. Read each sentence aloud three times. Then change it so it is true for you.</p>
        <h2>1. Say who you are</h2>
        <p>Change the words in bold.</p>
        <ul>
          <li>Hello, my name is <b>Amina</b>.</li>
          <li>I’m from <b>Pakistan</b>, and I live in <b>Lahore</b>.</li>
          <li>I’m a <b>student</b>. / I work in a <b>store</b>.</li>
          <li>I speak <b>Urdu</b> and a little English.</li>
          <li>I like <b>cooking</b> and <b>cricket</b>.</li>
        </ul>
        <p>No job and not a student? Say “I’m looking for a job”, “I take care of my children” or “I’m retired”.</p>
        <p>When you speak, use short forms: “I’m”, “it’s”, “don’t”. “I am” is correct too, but “I’m” is what you will usually hear.</p>
        <p>When these five sentences are easy, learn how to turn them into <To slug="introduce-yourself-in-english">a 10-, 30- or 60-second introduction</To>.</p>
        <h2>2. Answer the seven questions people ask first</h2>
        <p>Learn the short answer first. When it feels easy, use the longer one.</p>
        <table>
          <thead><tr><th>Question</th><th>Short answer</th><th>Longer answer</th></tr></thead>
          <tbody>
            <tr><td>How are you?</td><td>Good, thanks.</td><td>Good, thanks. And you?</td></tr>
            <tr><td>What’s your name?</td><td>Amina.</td><td>I’m Amina. What’s your name?</td></tr>
            <tr><td>Where are you from?</td><td>Pakistan.</td><td>I’m from Pakistan. I live in Lahore. And you?</td></tr>
            <tr><td>What do you do?</td><td>I’m a student.</td><td>I’m a student. I study biology. What about you?</td></tr>
            <tr><td>What do you like to do?</td><td>I like cooking.</td><td>I like cooking. I often cook with my sister. What about you?</td></tr>
            <tr><td>Why are you learning English?</td><td>For my job.</td><td>For my job. Some of our customers speak English. And you?</td></tr>
            <tr><td>How long have you been learning English?</td><td>Six months.</td><td>Six months. I study at home in the evening. Are you learning too?</td></tr>
          </tbody>
        </table>
        <p>The longer answers all work the same way: answer, add one small fact if you can, then ask a question back. “And you?” is enough. These two words keep a conversation alive. For more examples, see <To slug="english-small-talk">small talk questions and answers</To>.</p>
        <p>The last question has difficult grammar, but you do not need that grammar to answer it. When you hear “how long”, say how many months or years.</p>
        <h2>3. Know the same question in other words</h2>
        <p>You learn one question, and then a real person uses different words. These are common:</p>
        <table>
          <thead><tr><th>You know</th><th>You may hear</th></tr></thead>
          <tbody>
            <tr><td>How are you?</td><td>How’s it going? / How are you doing?</td></tr>
            <tr><td>What do you do?</td><td>What do you do for work? / Do you work or study?</td></tr>
            <tr><td>What do you like to do?</td><td>What do you do for fun? / What do you do in your free time?</td></tr>
          </tbody>
        </table>
        <p>Be careful with these questions. They sound close, but they are different:</p>
        <ul>
          <li>“What do you <b>do</b>?” is about your job. “What are you <b>doing</b>?” is about now.</li>
          <li>“How are you <b>doing</b>?” means “How are you?” Say “Good, thanks.”</li>
          <li>“How <b>old</b> are you?” is about your age. Say “I’m 25.” Do not ask this when you meet someone new.</li>
          <li>“Where are you <b>from</b>?” is about your country or city. “Where are you <b>calling from</b>?” is about where you are now.</li>
        </ul>
        <h2>4. Ask for help</h2>
        <p>These are the most useful sentences on this page.</p>
        <ul>
          <li>Sorry, I don’t understand.</li>
          <li>Can you say that again, please?</li>
          <li>Can you speak more slowly, please?</li>
          <li>What does “<b>lake</b>” mean?</li>
          <li>How do you say that in English?</li>
          <li>Let me think.</li>
        </ul>
        <p>Asking for help is not failing. A1 is the first of the six main levels of the European language scale. In its <Out href="https://europass.europa.eu/system/files/2020-05/CEFR%20self-assessment%20grid%20EN.pdf">official description</Out>, the other person repeats things, speaks slowly and helps you find your words. When these sentences feel easy, learn <To slug="what-to-say-when-you-dont-understand">how to ask about only the part you missed</To>.</p>
        <h2>5. Talk about today, yesterday and tomorrow</h2>
        <table>
          <thead><tr><th>When</th><th>Example</th></tr></thead>
          <tbody>
            <tr><td>Every day</td><td>I drink tea in the morning.</td></tr>
            <tr><td>Now</td><td>I’m drinking tea.</td></tr>
            <tr><td>Yesterday</td><td>I drank tea with my friend.</td></tr>
            <tr><td>Tomorrow</td><td>I’m going to drink tea with my friend.</td></tr>
          </tbody>
        </table>
        <p>With these four you can talk about most of your life.</p>
        <h2>6. Read two short conversations</h2>
        <h3>From hello to goodbye</h3>
        <div className="talk">
          <p><b>Lucía:</b> Hi! I’m Lucía. What’s your name?</p>
          <p><b>Bilal:</b> My name is Bilal. Nice to meet you.</p>
          <p><b>Lucía:</b> Nice to meet you too. Where are you from?</p>
          <p><b>Bilal:</b> I’m from Pakistan. I live in Karachi. And you?</p>
          <p><b>Lucía:</b> I’m from Colombia. What do you do?</p>
          <p><b>Bilal:</b> I work in a store. I sell phones. What about you?</p>
          <p><b>Lucía:</b> I’m a nurse. Do you like your job?</p>
          <p><b>Bilal:</b> Yes, I do. I talk to a lot of people.</p>
          <p><b>Lucía:</b> That’s nice!</p>
          <p><b>Bilal:</b> Sorry, I have to go now. It was nice talking to you.</p>
          <p><b>Lucía:</b> You too. Bye, Bilal!</p>
        </div>
        <p>Read both parts aloud. Then cover Bilal’s lines and answer as yourself.</p>
        <h3>When you get stuck</h3>
        <div className="talk">
          <p><b>Sara:</b> So, Minh, what do you do for fun?</p>
          <p><b>Minh:</b> Sorry, can you say that again, please?</p>
          <p><b>Sara:</b> Sure. What do you like to do in your free time?</p>
          <p><b>Minh:</b> Ah, OK! I like… let me think. I go in the water. How do you say that in English?</p>
          <p><b>Sara:</b> Swimming?</p>
          <p><b>Minh:</b> Yes! I like swimming. I swim every Sunday.</p>
          <p><b>Sara:</b> Nice! In a pool or in a lake?</p>
          <p><b>Minh:</b> What does “lake” mean?</p>
          <p><b>Sara:</b> It’s water with land all around it.</p>
          <p><b>Minh:</b> Ah, I understand. In a lake, near my house. And you? Do you like swimming?</p>
        </div>
        <p>Minh got stuck three times and asked for help three times. The conversation did not stop, and now Minh knows two new words.</p>
        <h2>7. Fix six common mistakes</h2>
        <p>People will usually understand you if you make these mistakes, so do not stop talking because of them. Choose one to fix this week.</p>
        <table>
          <thead><tr><th>Mistake</th><th>Correct</th><th>Remember</th></tr></thead>
          <tbody>
            <tr><td>I from Egypt.</td><td>I’m from Egypt.</td><td>You need “am” here.</td></tr>
            <tr><td>I’m nurse.</td><td>I’m a nurse.</td><td>Put “a” or “an” before a job.</td></tr>
            <tr><td>I have 25 years.</td><td>I’m 25.</td><td>For age, use “am”, not “have”.</td></tr>
            <tr><td>I no like coffee.</td><td>I don’t like coffee.</td><td>With “I”, put “don’t” before the verb.</td></tr>
            <tr><td>My brother work in a bank.</td><td>My brother works in a bank.</td><td>After “he”, “she” or one person’s name, add “s” to the verb.</td></tr>
            <tr><td>Yesterday I go to the market.</td><td>Yesterday I went to the market.</td><td>“Go” becomes “went” for the past.</td></tr>
          </tbody>
        </table>
        <h2>Your first 7 days</h2>
        <p>You need about 10 minutes a day. Always speak aloud. Reading silently does not train your mouth.</p>
        <table>
          <thead><tr><th>Day</th><th>What to do</th><th>You are done when</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>Make the five sentences in part 1 true for you.</td><td>You have said each one three times.</td></tr>
            <tr><td>2</td><td>Say the five sentences again.</td><td>You can say them without looking.</td></tr>
            <tr><td>3</td><td>Learn the sentences for help in part 4.</td><td>You can say three without looking.</td></tr>
            <tr><td>4</td><td>Answer the seven questions in part 2. Read part 3.</td><td>You have said a longer answer to each one.</td></tr>
            <tr><td>5</td><td>Read the two conversations in part 6.</td><td>You have answered Lucía as yourself.</td></tr>
            <tr><td>6</td><td>Say what you do every day, what you did yesterday and what you are going to do tomorrow (part 5). Record it.</td><td>You have listened once and fixed one mistake from part 7.</td></tr>
            <tr><td>7</td><td>Talk to one person in English.</td><td>You have said hello, asked one question and said goodbye.</td></tr>
          </tbody>
        </table>
        <h2>Day 7: what to say to a real person</h2>
        <ol>
          <li><b>Say hello:</b> “Hi, I’m Amina. I’m a beginner. Can you speak slowly, please?”</li>
          <li><b>Ask one question:</b> “Where are you from?”</li>
          <li><b>Answer when they say “And you?”</b> You practiced this on day 4.</li>
          <li><b>Say goodbye:</b> “I have to go now. It was nice talking to you. Bye!”</li>
        </ol>
        <p>This can take one minute, and it is a real conversation. Next week, do it again with another person and a new question. There are 33 beginner questions in our <To slug="english-conversation-topics">list of conversation topics</To>.</p>
        <h2>Find people at your level</h2>
        <p>On DunyaTalk, <Rooms>every room shows its level</Rooms>. Type “beginner” in the search box on the rooms page, and check that the language is English. “Any level” rooms are fine too. If nothing suitable is open, create a room and choose “Beginner” as the level. You enter muted, so you can listen first, and you can write in the room chat before you speak.</p>
      </>
    ),
  },
  {
    slug: "language-exchange",
    title: "Language Exchange Online: How It Works and How to Start",
    heading: "Language exchange online: how it works",
    description: "How to do a language exchange that lasts: finding the right partner, splitting the time fairly, a session plan, and common problems solved.",
    updated: "2026-12-29",
    related: ["english-speaking-partner", "practice-english-speaking-online-free", "english-conversation-topics"],
    body: (
      <>
        <p>In a language exchange, two people help each other for free. You speak Spanish and want English. Your partner speaks English and wants Spanish. You spend half the time in each language.</p>
        <h2>Is it right for you?</h2>
        <p><b>Yes, if</b> you can already hold a simple conversation, you want a regular partner, and you like helping someone with your own language.</p>
        <p><b>Maybe not yet, if</b> you are a complete beginner, or few people are learning your language. In that case practice with other learners first, where nobody has to share your native language.</p>
        <h2>Choose the partner well</h2>
        <ul>
          <li><b>Similar level.</b> If one of you is far ahead, the conversation slides into the stronger language.</li>
          <li><b>Time zones.</b> Find one hour that is comfortable for both, before anything else.</li>
          <li><b>A common interest.</b> Two football fans never run out of things to say.</li>
          <li><b>The same goal.</b> Someone preparing for an exam and someone looking for friends will both be disappointed.</li>
        </ul>
        <h2>A session that is fair</h2>
        <table>
          <thead><tr><th>Minutes</th><th>Language</th><th>What you do</th></tr></thead>
          <tbody>
            <tr><td>0 to 25</td><td>Language A only</td><td>Talk about the chosen topic</td></tr>
            <tr><td>25 to 30</td><td>Language A</td><td>Three corrections, not thirty</td></tr>
            <tr><td>30 to 55</td><td>Language B only</td><td>The same topic again</td></tr>
            <tr><td>55 to 60</td><td>Language B</td><td>Corrections, and agree the next time</td></tr>
          </tbody>
        </table>
        <p>Use a timer. It feels strict, and it prevents the most common argument. Next time, start with the other language.</p>
        <h2>How to correct each other</h2>
        <ul>
          <li>Do not interrupt for small mistakes. Write them down.</li>
          <li>Interrupt only when you do not understand.</li>
          <li>Choose the three mistakes that came up most.</li>
          <li>Say the natural version, and let your partner repeat it in a new sentence.</li>
        </ul>
        <p>It is fine to say “I don’t know why, we just say it like that.” You are a partner, not a teacher.</p>
        <h2>Common problems</h2>
        <ul>
          <li><b>We always end up in English.</b> Start with the weaker language, and set the timer.</li>
          <li><b>We have nothing to say.</b> Agree the topic one day before.</li>
          <li><b>My partner disappeared.</b> It happens to everyone. Keep two partners.</li>
          <li><b>It feels like dating.</b> Say clearly that you are there for the language. If it continues, stop.</li>
        </ul>
        <h2>Start on DunyaTalk</h2>
        <p>Put the languages you speak and the ones you are learning on your profile, so people can see at once if you match. Meet in a <Rooms>voice room</Rooms>, follow each other, and arrange the exchange in private messages. For a message you can copy, see <To slug="english-speaking-partner">how to find a speaking partner</To>.</p>
      </>
    ),
  },
];

export const guide = (slug: string) => GUIDES.find((g) => g.slug === slug);
