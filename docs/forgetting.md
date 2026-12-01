# Forgetting

A forget takes the memories it matches out of Search, History, Provenance
and the memory list, and withholds the words it removes. Its tombstone is
then checked against every later Add: a restatement with the same words is
refused, and a close one goes to review, which is shown the forgotten
statement. The `agent` Add mode makes one exception: the tombstone does not
refuse the user's own statement of the fact after the forget, and review
judges it as a new fact. That statement must meet every one of these
conditions:

- It is in a user message that the service received after the forget, by
  the service's clock. The message's own date must be after the forget too,
  so a late batch of older messages never counts.
- It states something: it is not a question or a forget request, and it does
  not name forgetting, erasing or the memory ("forget", "remember",
  "delete", "忘", "记住" and the like).
- It states the forgotten fact: it holds at least two of the fact's content
  words (all of them for a shorter fact) and at least half of them, or the
  message's embedding has a cosine of 0.6 or more to the forgotten statement.
- It shows no name a forget took, unless its words give that name (see the
  names below). After the forget of "I work at Ruijin Hospital", which also
  took "A hospital is named Ruijin Hospital.", "I still work at Ruijin
  Hospital." shows the hospital's name, so it is cut around the name or
  refused.

The exception never covers:

- the assistant's messages;
- the forget request and the words it quotes;
- a question;
- a message without a date, or one dated or received before the forget, such
  as a late batch from another tool;
- a later user sentence about something else, such as one that only names the
  place of a forgotten fact ("I visited Ruijin Hospital yesterday."): it is
  checked as a fact of its own.

Search does not drop such a statement, or a memory resting on it, for the
forgotten words it states again. The old messages stay withheld. The
`lean-local` and `full` Add modes make no exception.

In the `agent` Add mode, a forget also works inside sentences and on names:

- A forget of one detail of a sentence withholds the words of that detail
  and leaves readable the words that state the sentence's other facts, in
  Chinese and mixed-script sentences too, so their memories keep their
  quotes. After "请忘掉我的猫的名字" on "我的猫叫Bob，它三岁了", the memories
  that the user has a cat and that it is three years old can stay.
- When the detail cannot be cut out cleanly, for example when it is a word
  inside the user's phrase ("我的橘猫" for the cat's colour), the whole quote
  is withheld, and a memory that rested only on it can no longer be recalled
  (listed as `unreadable` in `affected`).
- A request to forget the name of the user's own person or pet, ending with
  the name phrase ("forget my brother's name", "forget my friend Alice's name",
  "忘掉我弟弟的名字", "忘掉我朋友小雪的名字") takes the memories that give that
  name, when they are about just one person or pet. Other memories about that
  person or pet that show the name are reworded to leave it out, or taken when
  they cannot be reworded; the prepare lists each in `affected` with its effect
  (`reworded`, `unreadable` or `forgotten`). A request for a nickname ("my
  cat's nickname", "小名") is handled like any other forget.
- A request for a detail of the user's own pet, person or thing (its colour,
  its breed, its age, the place the user works) can reword a memory that
  shows the detail beside other facts to leave it out, and withhold the words
  of the detail in place of the whole sentence. A memory that states only the
  detail ("The user's son is 7 years old.") is not reworded; when the forget
  takes it, it is forgotten whole. For the age of the user's child,
  grandchild, sibling, niece, nephew or pet animal, only a request that asks
  the age alone reads this way, and only a memory that names them or says
  the user has them is reworded to leave the age out ("The user's son is
  named Leo." for "forget my son's age"), when no other memory about them
  shows the name. When another memory about them shows it, the request is
  read as any other forget, and the name goes with the age. A memory whose
  sentence names a pet by an English breed and not by its kind ("Juno is my
  labrador.") can be reworded to only name the pet or say the user has one
  ("The user's dog is named Juno."), and only when the sentence says no more
  than the reworded memories keep: with more ("labs are the best"), that
  rewording is not made.
- A memory or a saved sentence that names a name, value or number of a
  forgotten memory as not, or no longer, the case is read too: "I live at 27
  Pine Lane now, not 14 Oak Street." beside a forgotten old address. For each
  target of the forget not marked `bundled` (a target that also states an
  unrelated fact, which goes whole), the rule takes one that names a name,
  number, code or e-mail address the target states as its own in a contrast
  beside another (", not ...", ", no longer ...", "rather than ...", "instead
  of ...", and "and not ..." in a clause about the target's own subject). It
  also takes one in which a clause of the user's own names such a value as
  ended: a clause whose subject is the user ("I", "we", "the user"), or the
  one of the user's the target is about, named by the same words and saying
  what the target says of it ("My brother no longer works at ..." or "My older
  brother ..." beside a forgotten "The user's brother works at ...", never "My
  brother no longer shops at ..."; "My dad ..." or "Dad ..." beside "The
  user's father ...", "The book club ..." beside "The user's book club ...").
  The value comes after a word that says it ended ("no longer", "stopped",
  "quit", "used to", "previously", "formerly", "previous", "former", or "from"
  after "moved", "switched", "changed" or "transferred"), or before "anymore"
  or "any longer". A clause whose subject is the user names it so beside any
  target, one about the user's people too. Other shapes are read more
  narrowly. The user's previous or former one named as what it was names that
  value alone ("Northgate Freight" of "My former employer was Northgate
  Freight.", "Ironworks" of "In the past, my gym was Ironworks.", none of "My
  former colleague works at ..." or of "... was the hospital's head nurse"),
  and words saying one is no longer the user's name only the words before them
  ("Dr. Vantreese" of "Dr. Vantreese is no longer my dentist", never "no
  longer my sister's dentist"). A clause opening with "Previously," or "In the
  past," whose subject is the user names the value only beside a target that
  does not say what one of the user's people or things does, and only when it
  says what the target says ("Previously, I worked at ..." beside a forgotten
  "The user works at ..."). A change of the user's own thing names the value
  it changed from ("I changed my PIN from ...", never "Mum changed her dentist
  from ..."), and so does a move right after "moved out of", "moved back from"
  or "relocated from" ("We moved out of 31 Birch Row in May"). The model
  reads a leaving of a place named right after "left" in a clause of the
  user's own ("I left Ruijin Hospital after eight years"), unless it is for a
  time of day or an errand ("left the office at 6pm", "... after lunch", "...
  with a prescription"), when no ending word comes before the value; a
  leaving of a job at a place ("I left my job at Ruijin Hospital") is read by
  neither, and a Chinese leaving goes by rule as an ending word. A place, day or month the target
  holds at ("in Xiamen", "on Mondays") counts only in a clause about the
  target's subject that says what the target says of it ("I live in Hangzhou
  now, not Xiamen.", "I moved from Xiamen to Hangzhou.", never "I moved out of
  the Xiamen office."; the model reads that one); a year counts as any other
  number does.
  In a clause whose subject is someone or something else, the ending words of
  the first list take a forgotten number, code or e-mail address that follows
  them ("the previous one was 07700 900 552") or comes before "anymore". Words
  saying a value no longer holds ("is no longer valid", "was cancelled",
  "expired") take a forgotten number, code or e-mail address before them as
  the user's thing the target names: one that opens its clause ("so 1745 is no
  longer valid"), one in a clause about the target's subject or opening with
  an old mark ("My old PIN, 5521, no longer works", "the old 365102 is
  cancelled"), or one in a sentence that names a thing the target names ("My
  library card 4929118 has expired"), each only when every word before it, and
  between it and those words, that names a thing names one the target names.
  They take none of someone else's ("My sister's locker 305 was replaced") and
  none after another thing's name ("Bus 305 was cancelled", or "My old library
  card 4402 has expired" beside a forgotten door code 4402), and a name only
  when they say it is no longer the user's; the model reads the other names
  they show ("the hospital pharmacy is closed on Sundays"). Chinese sentences
  are read with their own contrast and ending words: a clause naming a value
  before the words that void it names that value when an old mark comes right
  before it, and otherwise only a number, code or e-mail address; it names a
  number, code or e-mail address when the two characters right before it are
  in the target, or when an old mark alone comes before it (an old door code's
  number beside a forgotten door code); a clause naming one as no longer the
  user's names it; a clause telling what a value changed to names the old
  value only ahead of its verb, where it names a value the target states in
  any of its words.
  The model checks other contrasts, and the memories and sentences that name a
  value the forgotten memory or sentence states as ended (not a number, code
  or e-mail address of another thing alone), against that memory or sentence.
  When no memory or sentence is read as stating a request that names a name,
  code or e-mail address alone ("forget Halvorsen Shipping", "Can you forget
  Halvorsen Shipping?"), and a memory names it as ended or not the case, the
  model reads the memories that show it against the request, past ones too;
  those it confirms go. One that the rule or the model takes is reworded
  without the old value or forgotten with it, and the prepare lists which. A
  quote or a sentence that names the old value is withheld, the part that
  names it or the whole. The rule reads a number or code in other written
  forms too: with or without the spaces and hyphens between its digits, with
  one to three capital letters before it apart or together ("BA 2490" or
  "BA2490"), and, with eight digits or more, with or without a country code or
  a leading 0. A number in a date's shape ("12-07", "40-47") is read only as
  written, unless it has six digits or more and could not be a date
  ("40-47-84" is "404784").
- A memory that states the current value beside a forgotten one is reworded
  without the old value, or forgotten with it; the prepare lists which. A
  rewording leaves out the words that name the old value: a tail (", not 14
  Oak Street", "rather than Arkwright Media", "and not BA2490"), a clause
  before the current value ("no longer attends Qiming Kindergarten and has
  transferred to Lanwan Kindergarten"), a last clause saying it no longer
  holds ("..., so 1745 is no longer valid"), or the place or code it left
  ("moved from Shanghai to Hangzhou", "changed from 3806 to 23806"). The old
  value is withheld from the memory's quotes, with the
  words there that name it as replaced ("not the fernmail one"), and the
  store checks the new wording before it writes it. A contrast that gives a
  code or number by its last characters ("not the 1234 one" for
  "13800001234") names that code. Such a memory marked sensitive
  (credentials, health) is forgotten whole, with every quote.
- When the old value is told in the same sentence as the new one ("I used to
  live at 14 Elm Street, now I live at 27 Birch Lane."), the old value's
  part of the sentence is withheld, or the sentence whole; the prepare lists
  the memories that rest on it. For a request for the old value, a Chinese
  clause telling what a value changed to loses only what it names of the
  forgotten value ahead of its verb, and keeps the new value.
- A request whose words the model matches to no memory, and that none of the
  rules above covers ("forget Dr. Lee" with no memory of a Dr. Lee), answers
  `nothing_matched`, and nothing is forgotten.
- The confirm then checks what it left. It answers `incomplete`, with a last
  outcome `left_readable` that names no memory, when one of these checks
  finds something:
  - a sentence its prepare listed is still wholly readable;
  - a memory it removed or hid, or a past memory it left, leaves its own
    sentence wholly readable with a value it shares with a memory it took,
    or with an older memory it removed or hid that shares one: a name,
    place, number or code one of them states as its own value, or, for a
    past memory, the place both give as where someone lives;
  - a memory its prepare listed as forgotten or unreadable is still read
    with such a name, value, number or code;
  - a current memory, a readable part of its quotes, or a readable saved
    sentence other than a forget request still names a name, value or number
    of a target it forgot that is not marked `bundled`, or of an older memory
    it removed or hid that shares a value with what it took, as not, or no
    longer, the case, as the rule above reads it;
  - the value a rewording left out is still shown by a current memory, or by
    a readable part of a message the plan withholds from or the reworded
    memory quotes;
  - any version of a memory that History shows (the memories the list hides
    behind a forget's names too), or a sentence of any saved message that
    Search delivers (the words of a forget request, which Search withholds,
    aside), still shows a value the forget took: a name, code, e-mail
    address, date, amount of money or, in a Chinese request, a Latin word (a
    letter, then two or more letters or digits) that is all of the part of
    an e-mail address before its "@", that the request's own words name and
    a memory or sentence the forget took gives too; or a code or e-mail
    address of what it took. Such a
    value counts wherever it is shown, in a memory the forget keeps as
    another fact too (a bike lock with the digits of a forgotten door code).
    Of the request, only its ask is read, not a new fact it tells after a
    comma, a dash or in a clause of its own subject ("Forget my old flat at
    14 Rowan Terrace, I live at 9 Elm Close now." names "Rowan Terrace"); an
    ask that comes after what the request tells first is read from its
    asking word ("I moved from Tamsworth to Kilbrae, forget Tamsworth" names
    "Tamsworth"). A name counts for a request about a thing, not one that
    states a fact ("forget the Halberd Choir", not "forget that I sing in a
    choir") nor one that asks a detail of someone ("forget where Pavel
    lives" names no name of Pavel's), and not where a word naming a kind of
    value follows it two words or fewer apart: number, code, PIN, password,
    ID, e-mail, address, plate, licence, passport, IBAN, postcode or ZIP
    ("forget my Netflix password" names no "Netflix"); for a request for a
    former thing of the user's by its kind, "forget my former employer", the
    names of what it took that no memory it kept also gives, but a person's
    name. The
    town after a street address ("London" of "22 Baker Street, London") is
    no name the request asks. A name is read as written, an apostrophe, an
    accent or an "&" included ("O'Neill", "José Álvarez", "Smith & Jones").
    A name of one word is read where it stands alone, not inside another
    name ("Okonkwo" of "Dr. Okonkwo" is not read in "Ada Okonkwo"), and a
    name told without the word that ends it ("Wrenfield" of "the Wrenfield
    Cafe") is never read as a place ("lives in Wrenfield"). A code is read
    as written and in other written forms: grouped with spaces or glued
    ("KX19 BHT", "KX19BHT", "07700 900123"), a code with letters with or
    without its hyphens ("MX-55210"), the start or end of a longer run
    ("GB29 NWBK" of a glued IBAN), after a Chinese plate's province letter.
    A date the request names is read where a text gives the same day in
    digits, with its year or its month's name ("3/11/2015", "3 November
    2015", "2015-11-03", "November 3", the Chinese year, month and day in
    digits); two numbers alone ("24/7", "9-5") are no date. An amount of
    money is read where a text gives the same sum in digits, with a
    currency sign or word or the Chinese ten-thousand ("£52,000", "52000
    pounds", "5.2万"), or in Chinese numerals of thousands or ten-thousands
    ("五万二千"), in the same currency where both name one; a number alone
    ("in 2000") is no amount. The codes of what it took are every one of a
    target's statement, the one a sentence gives alone, and those a
    contrast, an ended part or a rewording names as replaced; a year ("June
    2019", "spring 2018"), an ordinal ("the 23rd floor"), the numbers of a
    date ("4 March 2016", "May 3, 2018") and an amount of money or a measure
    are none unless the request names them, and a month with its year is no
    value a request names. A name a forget of a name took goes by the name
    rules below instead, which read whose name a text gives;
  - for a request that states a fact of the user's own by its verb and
    names alone ("forget that I worked at Northwind"), any version History
    shows of a memory the confirm hid still shows a name the request gives,
    or a memory or a sentence Search delivers states the fact of the user
    again with the request's verb and that name ("The user works at
    Northwind as an analyst."). A memory about someone else ("The user's
    brother works at Northwind."), of another verb ("The user visits
    Northwind.") or giving the name outside the clause of that verb ("The
    user works at Fabrikam, which competes with Northwind.") is another
    fact, and so is every other fact of the same verb and name when the
    request tells its fact apart ("forget that I lived in Shanghai as a kid"
    beside "The user lives in Shanghai.").

  The plan keeps only keyed digests of the values, names and verbs these
  checks read, never their words.

  After `left_readable`, the plugins prepare the forget once more and report
  the answer to the user.

In the `agent` Add mode, the Add of the request's own turn stores no memory
resting only on the words that ask to forget. A sentence that the in-chat
rules read as a request is read up to where they end it. One they read as
none is read as a request up to the end of its first clause, a dash or a
clause of its own subject ("Erase my old number 07700 900123 — the new one
is 07700 900456.") when it opens by asking the memory to forget a value or a
thing of the user's own: "forget" with a value of the user's or the old one
("forget the old one 07700 900123"), "drop Quillon from your memory",
"Don't remember my PIN 4821 anymore.", a plain ask to delete one of the
user's own values ("Remove my old passport number 533180942 please.",
"please delete my previous phone number"), and the Chinese asks to forget
the user's own or former thing. A Chinese ask to delete is a request only
where the in-chat rules read one. A "forget" with only a name, someone's
value or a number ("forget Pemberley Analytics", "Forget 14 Rowan
Terrace."), or a Chinese ask to forget any other thing, is a request only
when the user's message says nothing else, words of thanks aside. A
sentence telling what the user did is none (the Chinese for "I deleted the
old photos, so ..."), nor is a change told with a name ("Forget Paris,
let's do Rome instead."), a plan the user calls off ("Forget dinner
tonight, I'm too tired."), a "forget" that sets aside a word naming nothing
("Forget it, ..."), an ask to delete a thing that is no value ("Delete my
old Gmail account, ...") or a span of years ("Delete my 2019 - 2020 tax
returns, ..."), an ask to delete a value from another place than the
memory ("Delete my old email jo@example.com from both accounts."), or an ask
that says when to do it ("Delete my old account number 40071234 once you
close it."). An ask for a value after what a sentence tells first ("My new
number is 07700 900456, forget the old one 07700 900123.") is read as a
request from its asking word. A memory resting on what the user tells
outside the request is stored, and so is one resting on the assistant's
reply alone when the in-chat rules read no request in the turn. A name the
request gives leaves a memory that names it as replaced
("Forget my old gym Ironworks, I train at Peak Fitness now." stores "The
user trains at Peak Fitness now."). A number it gives (any number of a
request the in-chat rules read, only those of its values otherwise) leaves a
memory where it follows "not", "rather than", "instead of" or "no longer"
after a space (", not 555-0100", "instead of 3pm"), or "from" before "to";
a memory that gives such a number where none of its own quotes does is not
stored.

**Names.** In the `agent` mode, after a forget that took a name, each fact a
later Add proposes is read for that name before review:

- The name is read as the name of the one who bore it (the bearer),
  unless the Add gives it to someone else with a word such as "coworker" or
  "friend" ("My coworker Bob knocked my coffee over."), in a sentence that
  names nothing of the bearer's sort. When in doubt, it is the bearer's. A
  Chinese name, which may also be an ordinary word, is the bearer's in a
  sentence that names the bearer's sort or that a fact about the bearer
  quotes.
- A fact that shows the bearer's name is cut around it: its quotes leave the
  name out, and its statement names the bearer by its tie ("the user's cat")
  or says "someone" when nothing tells whom the name means ("Someone phoned
  the user from London last night."). A fact that cannot drop the name, or
  keeps no quote, is refused, and so is one that would say "someone" for a
  place or an organisation.
- The name's words that a cut or a refusal leaves out are withheld in the
  new message before review, whatever review then decides.
- Review then judges what is left as it judges any fact: it may keep it,
  refuse it or leave it pending. After "Forget my sister's name.", "Anna
  called me yesterday." can be cut to "Someone called the user yesterday."
  before review, which judges that.
- The user's own later, dated words that give the name ("My cat is called
  Bob.", "Her name is Anna.") are not cut, and review judges them. A naming
  of the name that the user's words do not give is refused.
- Words that give a new name and set the forgotten one aside ("Sorry, I got
  that wrong earlier: my cat is called Max, not Bob.") keep the new name, as
  "The user's cat is named Max."; the forgotten name is cut from the memory
  and its quote.

Search and the memory list drop a hit that names a name a forget recorded,
unless two or more remaining memories still state that name, the forget that
took it read and kept the hit, or the user's own later words give it again
(above). The plugins recall through Search.

A model decides which memories a request matches. The prepare returns
`confirmation_required` or `nothing_matched`, the matched memories in
`candidates`, and the other memories the forget changes in `affected`, so a
client can show the list before it confirms.
