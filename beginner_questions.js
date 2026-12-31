// Friendly Beginner / "Back to Basics" Java track (30 monoliths + 5 three-stage mini-bosses = 45 challenges)
// Every challenge includes a short plain-English `lesson` so players genuinely relearn Java as they play.

export const BEGINNER_DISTRICTS = [
  // =========================================================================
  // ISLAND I: HELLO JAVA MEADOW
  // =========================================================================
  {
    id: 0,
    name: 'Hello Java Meadow',
    shortName: 'I. Hello Java',
    tagline: 'Variables • Printing • Loops • Methods',
    challenges: [
      {
        id: 'b0_c0',
        shortTitle: 'Variables',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 100,
        title: 'Declaring Your First Variable',
        lesson: 'A variable is a named box for a value, written as `type name = value;` (`=` puts the value in, `;` ends the instruction). Java needs the type first: `int` for whole numbers, `double` for decimals, `boolean` for `true`/`false`, and `String` for text. Ignore the `class`/`main` wrapper lines for now — the boss at the end of this island explains them.',
        prompt: 'Fill in the Java type for a whole number (no decimal point).',
        code: `public class Main {
    public static void main(String[] args) {
        ___ lives = 3;
        double speed = 5.5;
        String hero = "Duke";
        boolean ready = true;
    }
}`,
        blankPlaceholder: 'Java type',
        accepted: ['int'],
        hint: '3-letter type used for whole numbers like 3, 42, or -7.',
        explanation: '`int` stores whole numbers (32-bit integers). Use `double` for decimals like `5.5`, `boolean` for `true`/`false`, and `String` (capital S!) for text in double quotes. Java is compiled — checked and translated before it runs — so a wrong type is a compile error, caught before the program starts.',
        modernTip: 'In Java, text literals ALWAYS use double quotes `"Duke"` — single quotes `\'D\'` are only for a single `char`.'
      },
      {
        id: 'b0_c1',
        shortTitle: 'Printing',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 100,
        title: 'System.out.println Basics',
        lesson: 'The console is the text output area. `System.out.print()` stays on the same line, while `System.out.println()` prints, then moves to a new line. With text, `+` glues pieces together, but parentheses do the maths first: `"Level " + (1 + 1)` glues `"Level "` to `2`.',
        prompt: 'What does this code print to the console?',
        code: `System.out.print("Hello ");
System.out.println("Java!");
System.out.println("Level " + (1 + 1));`,
        options: [
          'Hello Java! (line 1)\nLevel 2 (line 2)',
          'Hello Java! Level 11',
          'Hello (line 1)\nJava! (line 2)\nLevel 2 (line 3)',
          'Hello Java! (line 1)\nLevel 11 (line 2)'
        ],
        answer: 0,
        explanation: '`print("Hello ")` does NOT add a newline, so `"Java!"` attaches right after it. Parentheses force `1 + 1` to add numerically first (`2`) before joining with `"Level "`.',
        modernTip: 'Without parentheses, `"Level " + 1 + 1` goes left-to-right and prints `"Level 11"`!'
      },
      {
        id: 'b0_c2',
        shortTitle: 'If / Else',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 100,
        title: 'Making Decisions with if / else if',
        lesson: 'An `if` runs its `{ ... }` block only when its condition (the test in parentheses) is `true`. `>=` means "at least", so `score >= 90` asks "is score 90 or more?" Java checks `if`, then `else if`, top to bottom and runs ONLY the FIRST true block; `else` is the fallback if none match.',
        prompt: 'What gets printed when `score = 85`?',
        code: `int score = 85;
if (score >= 90) {
    System.out.println("A");
} else if (score >= 80) {
    System.out.println("B");
} else {
    System.out.println("C");
}`,
        options: ['A', 'B', 'C', 'B and C'],
        answer: 1,
        explanation: '`85 >= 90` is false, so Java skips `"A"`. Next, `85 >= 80` is true, so it prints `"B"` and skips the remaining `else` block completely.',
        modernTip: 'Use `&&` for AND, `||` for OR, and `!` for NOT inside conditions.'
      },
      {
        id: 'b0_c3',
        shortTitle: 'For Loops',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 110,
        title: 'Counting with a for Loop',
        lesson: 'A `for` loop repeats its block. Its 3 parts are `start; keep going while this is true; step after each round`. Here `i` is a counter starting at `0`, `i < 3` keeps it going below `3`, and `i++` means `i = i + 1`.',
        prompt: 'What does this loop print?',
        code: `for (int i = 0; i < 3; i++) {
    System.out.print(i + " ");
}`,
        options: [
          '0 1 2 3 ',
          '1 2 3 ',
          '0 1 2 ',
          '0 1 '
        ],
        answer: 2,
        explanation: 'Starting at `0` and looping while `i < 3` runs for `i = 0`, `1`, and `2` — then stops when `i` becomes `3`. That gives exactly 3 iterations!',
        modernTip: 'Java programmers start counting at `0` because array and list indexes start at `0`.'
      },
      {
        id: 'b0_c4',
        shortTitle: 'Arrays',
        typeLabel: 'Spot the Bug',
        kind: 'bug',
        xp: 110,
        title: 'Watch Out for Array Index 0!',
        lesson: 'An array is an ordered row of values of one type: `String[] pets = {"Cat", "Dog", "Bird"}`. You read a slot with square brackets, `pets[0]`, and positions (indexes) count from `0`, so length 3 means indexes `0`, `1`, `2`. `pets.length` is the count (`3`). Asking for index `3` crashes with an error called `ArrayIndexOutOfBoundsException`.',
        prompt: 'Click the line that crashes with `ArrayIndexOutOfBoundsException`.',
        code: `String[] pets = {"Cat", "Dog", "Bird"};
System.out.println(pets.length);
System.out.println(pets[0]);
System.out.println(pets[3]);`,
        bugLine: 3,
        explanation: '`pets` has 3 items, so its last valid index is `pets.length - 1` (which is `2`). `pets[3]` tries to read a 4th slot that does not exist!',
        modernTip: 'Use an enhanced for-each loop `for (String pet : pets)` whenever you don\'t need the index number.'
      },
      {
        id: 'b0_c5',
        shortTitle: 'Methods',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 110,
        title: 'Returning a Value from a Method',
        lesson: 'A method is a named, reusable block of code. In `int add(int a, int b)`, the `int` before the name is the type it hands back, and `a`/`b` are its inputs (parameters). `void` means it hands back nothing. One keyword sends the result back to the caller — the code that called the method.',
        prompt: 'Fill in the keyword that sends `a + b` back from the `add` method.',
        code: `public static int add(int a, int b) {
    ___ a + b;
}`,
        blankPlaceholder: 'keyword',
        accepted: ['return'],
        hint: '6-letter keyword used at the end of a method to hand back a result.',
        explanation: '`return` exits the method immediately and hands the computed value (`a + b`) back to whoever called `add(...)`.',
        modernTip: 'If a method prints something and doesn\'t give back a value, set its return type to `void`.'
      }
    ],
    boss: {
      id: 'b0_boss',
      shortName: 'Loop Goblin',
      title: 'Mini-Boss: First Program Checkpoint',
      stages: [
        {
          kind: 'mcq',
          lesson: 'Every runnable Java application starts inside a special `main` method.',
          prompt: 'Stage 1/3 — Which method runs first when you launch a Java program?',
          code: `public class Hello {
    // Java starts right here!
}`,
          options: [
            'public void start()',
            'public static void main(String[] args)',
            'public int run(int x)',
            'private void init()'
          ],
          answer: 1,
          explanation: '`public static void main(String[] args)` is the exact starting method the JVM (the program that runs Java) looks for. Word by word: `public` = callable from outside, `static` = belongs to the class, `void` = returns nothing, `String[] args` = any text inputs typed when launching. A `public class Hello` also lives in a file named `Hello.java`.'
        },
        {
          kind: 'fill',
          lesson: 'Use `=` to assign a value, and `==` to compare two numbers for equality.',
          prompt: 'Stage 2/3 — Complete the `if` check to test whether `hp` is equal to zero.',
          code: `if (hp ___ 0) {
    System.out.println("Game Over!");
}`,
          blankPlaceholder: 'operator',
          accepted: ['=='],
          hint: 'Two equals signs in a row (not just one!).',
          explanation: 'Single `=` assigns a value, while double `==` checks if two primitive values (like `int`) are equal.'
        },
        {
          kind: 'mcq',
          lesson: 'A `while` loop repeats as long as its condition stays `true`.',
          prompt: 'Stage 3/3 — How many times does this `while` loop print `"Beep"`?',
          code: `int count = 0;
while (count < 2) {
    System.out.println("Beep");
    count++;
}`,
          options: ['1 time', '2 times', '3 times', 'Forever'],
          answer: 1,
          explanation: 'It runs for `count = 0`, increments to `1`, runs for `count = 1`, increments to `2`, then `2 < 2` is false so it stops!'
        }
      ]
    }
  },

  // =========================================================================
  // ISLAND II: OBJECTS & CLASSES VILLAGE
  // =========================================================================
  {
    id: 1,
    name: 'Objects & Classes Village',
    shortName: 'II. Classes & OOP',
    tagline: 'Blueprints • new • Constructors • Inheritance',
    challenges: [
      {
        id: 'b1_c0',
        shortTitle: 'Creating Objects',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 120,
        title: 'Turning a Class into an Object',
        lesson: 'A `class` is a blueprint (like a cookie cutter). You create a real object from it using the keyword `new` followed by the class name and `()`. A variable declared inside the class (`String name;`) is a field — data each object carries — and a dot reaches into an object: `buddy.name` is the name stored in buddy.',
        prompt: 'Fill in the keyword that creates a brand-new `Dog` object.',
        code: `public class Dog {
    String name;
}

Dog buddy = ___ Dog();
buddy.name = "Buddy";`,
        blankPlaceholder: 'keyword',
        accepted: ['new'],
        hint: '3-letter keyword that allocates a fresh object in memory.',
        explanation: '`new Dog()` calls the constructor and builds a real `Dog` object in memory, storing a reference to it inside `buddy`.',
        modernTip: 'You can create as many independent objects (`buddy`, `luna`, `max`) as you want from the same `Dog` class!'
      },
      {
        id: 'b1_c1',
        shortTitle: 'Constructors',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 120,
        title: 'Using `this` Inside a Constructor',
        lesson: 'A constructor is setup code that runs when `new` creates an object; it has the exact same name as the class and no return type. Values passed in, like `"Alex"`, are arguments; the variables receiving them in the parentheses are parameters. `this.name` means the field on THIS object, distinguishing it from the parameter `name`.',
        prompt: 'What does this code print?',
        code: `class Player {
    String name;
    Player(String name) {
        this.name = name;
    }
}
Player p = new Player("Alex");
System.out.println(p.name);`,
        options: ['null', 'name', 'Alex', 'Compile error'],
        answer: 2,
        explanation: '`this.name = name;` copies the parameter `"Alex"` into the object\'s own `name` field. Without `this.`, you would just assign the parameter to itself!',
        modernTip: 'Java requires constructors to have NO return type — not even `void`.'
      },
      {
        id: 'b1_c2',
        shortTitle: 'Encapsulation',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 120,
        title: 'Why Mark Fields `private`?',
        lesson: 'An access modifier (`public`, `private`) controls who may touch a field or method. Encapsulation means keeping internal data `private` and offering `public` methods instead: a getter reads a value (`getBalance()`), a setter changes it safely. That way nobody can sneak invalid data in.',
        prompt: 'Which access modifier hides a field so ONLY code inside the same class can touch it directly?',
        code: `public class BankAccount {
    ??? double balance;

    public double getBalance() {
        return balance;
    }
}`,
        options: ['public', 'private', 'static', 'void'],
        answer: 1,
        explanation: '`private` prevents other classes from doing `account.balance = -999999;`. Instead, they must go through safe methods like `deposit(amount)` and `withdraw(amount)`.',
        modernTip: 'Good rule of thumb: start fields as `private`, and only expose the methods callers actually need.'
      },
      {
        id: 'b1_c3',
        shortTitle: 'Inheritance',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 120,
        title: 'Reusing Code with Inheritance',
        lesson: 'One class can inherit fields and methods from another parent class using `extends` ("a Cat IS-A Animal").',
        prompt: 'Fill in the keyword so `Cat` inherits from `Animal`.',
        code: `class Animal {
    void eat() {
        System.out.println("Nom nom");
    }
}

class Cat ___ Animal {
    void meow() {
        System.out.println("Meow!");
    }
}`,
        blankPlaceholder: 'keyword',
        accepted: ['extends'],
        hint: '7-letter keyword meaning "builds on top of this parent class".',
        explanation: 'Because `Cat extends Animal`, every `Cat` object automatically gets `eat()` as well as its own `meow()` method!',
        modernTip: 'A Java class can only `extends` ONE parent class, but it can `implements` many interfaces.'
      },
      {
        id: 'b1_c4',
        shortTitle: '@Override',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 130,
        title: 'Customizing Inherited Behavior',
        lesson: 'A child class can replace (override) a parent method with its own version; `@Override` asks Java to double-check the spelling. A variable typed as the parent can hold a child object — `Animal a = new Dog();` — and Java runs the method of the real object inside, not the variable type.',
        prompt: 'What gets printed?',
        code: `class Animal {
    void speak() { System.out.println("..."); }
}
class Dog extends Animal {
    @Override
    void speak() { System.out.println("Woof!"); }
}
Animal a = new Dog();
a.speak();`,
        options: ['...', 'Woof!', 'Nothing', 'Compile error'],
        answer: 1,
        explanation: 'Even though the variable type is `Animal`, the REAL object in memory is a `Dog`! Java calls `Dog`\'s overridden `speak()` method — this is called **polymorphism**.',
        modernTip: 'Always add `@Override` so the compiler catches typos like `speek()` immediately.'
      },
      {
        id: 'b1_c5',
        shortTitle: 'toString()',
        typeLabel: 'Spot the Bug',
        kind: 'bug',
        xp: 120,
        title: 'Fixing Ugly Object Prints',
        lesson: 'When you pass an object to `System.out.println(book)`, Java calls `book.toString()`. By default, it prints something ugly like `Book@4a574795` unless you override it! Remember: text in double quotes is printed literally, while a variable name outside quotes inserts its value.',
        prompt: 'Click the line inside `toString()` that forgets to include the book\'s title.',
        code: `class Book {
    String title;
    Book(String title) { this.title = title; }
    @Override
    public String toString() {
        return "Book: title";
    }
}`,
        bugLine: 5,
        explanation: 'Putting `title` inside the double quotes prints the literal word `"Book: title"` instead of the variable\'s value! Change it to `return "Book: " + title;`.',
        modernTip: 'Modern Java `record Book(String title) {}` auto-generates a nice `toString()` for free!'
      }
    ],
    boss: {
      id: 'b1_boss',
      shortName: 'Buggy Blueprint',
      title: 'Mini-Boss: Class Design Checkup',
      stages: [
        {
          kind: 'mcq',
          lesson: 'A `class` is the blueprint; an `object` is a specific instance built from it.',
          prompt: 'Stage 1/3 — If you have `Car c1 = new Car();` and `Car c2 = new Car();`, how many `Car` objects exist?',
          code: `Car c1 = new Car();
Car c2 = new Car();`,
          options: ['1 shared object', '2 separate objects', '0 objects', '3 objects'],
          answer: 1,
          explanation: 'Each `new Car()` creates its own independent object in memory — changing `c1.color` won\'t change `c2.color`!'
        },
        {
          kind: 'fill',
          lesson: 'Most fields and methods belong to each object, so you need `new` before using them. A `static` one belongs to the CLASS itself, shared by all objects, so you call it through the class name with a dot — no object needed.',
          prompt: 'Stage 2/3 — What keyword lets you call `MathHelper.doubleIt(5)` without writing `new MathHelper()`?',
          code: `public class MathHelper {
    public ___ int doubleIt(int n) {
        return n * 2;
    }
}`,
          blankPlaceholder: 'keyword',
          accepted: ['static'],
          hint: 'Same keyword used in `public static void main`.',
          explanation: '`static` attaches the method to the class itself so you can call `MathHelper.doubleIt(5)` directly.'
        },
        {
          kind: 'mcq',
          lesson: 'Inside a child class constructor, `super(...)` calls the parent class constructor.',
          prompt: 'Stage 3/3 — What does `super(name)` do inside `Dog(String name)`?',
          code: `class Dog extends Animal {
    Dog(String name) {
        super(name);
    }
}`,
          options: [
            'Deletes the parent class',
            'Calls the Animal(String name) constructor to initialize parent fields',
            'Makes the Dog static',
            'Prints the dog\'s name'
          ],
          answer: 1,
          explanation: '`super(...)` passes setup arguments straight to the parent class constructor so inherited fields are initialized cleanly.'
        }
      ]
    }
  },

  // =========================================================================
  // ISLAND III: STRINGS & COLLECTIONS WORKSHOP
  // =========================================================================
  {
    id: 2,
    name: 'Strings & Collections Workshop',
    shortName: 'III. Strings & Lists',
    tagline: '.equals() • ArrayList • HashMap • try/catch',
    challenges: [
      {
        id: 'b2_c0',
        shortTitle: 'Compare Strings',
        typeLabel: 'Spot the Bug',
        kind: 'bug',
        xp: 120,
        title: 'Always Compare Strings with .equals()',
        lesson: '`Scanner` reads keyboard input: `new Scanner(System.in)` connects it to the keyboard and `sc.nextLine()` waits for the user to type a line and press Enter. (In a real file this needs `import java.util.Scanner;` at the top — snippets here omit imports.) For numbers use `==`, but for `String` text ALWAYS use `.equals()` so Java compares the actual letters, not memory addresses!',
        prompt: 'Click the line that compares two Strings the wrong way.',
        code: `Scanner sc = new Scanner(System.in);
String answer = sc.nextLine();
if (answer == "yes") {
    System.out.println("Awesome!");
}`,
        bugLine: 2,
        explanation: '`answer == "yes"` checks whether both variables point to the exact same object in memory — which is usually `false` for user input! Use `"yes".equals(answer)` instead.',
        modernTip: 'Writing `"yes".equals(answer)` also prevents a crash if `answer` happens to be `null`!'
      },
      {
        id: 'b2_c1',
        shortTitle: 'String Methods',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 120,
        title: 'Strings Never Change in Place',
        lesson: 'In Java, `String` is **immutable** — calling `.toUpperCase()` returns a brand-new `String` and leaves the original untouched unless you save it!',
        prompt: 'What gets printed?',
        code: `String word = "java";
word.toUpperCase();
System.out.println(word);`,
        options: ['JAVA', 'java', 'Java', 'Compile error'],
        answer: 1,
        explanation: 'Because we didn\'t save the result (`word = word.toUpperCase();`), the uppercase copy was thrown away and `word` is still `"java"`!',
        modernTip: 'To reassign it, write `word = word.toUpperCase();`.'
      },
      {
        id: 'b2_c2',
        shortTitle: 'ArrayList',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 130,
        title: 'Growing Lists with ArrayList',
        lesson: 'Unlike fixed-size arrays, an `ArrayList` grows and shrinks. `ArrayList<String>` means "a list holding Strings" — the type in `< >` says what may go in, and the empty `<>` on the right lets Java infer it. Use `.add(item)` to add, `.get(i)` to read, and `.size()` to count.',
        prompt: 'Fill in the method name to add `"Pizza"` to the `foods` list.',
        code: `ArrayList<String> foods = new ArrayList<>();
foods.___("Pizza");
System.out.println(foods.size()); // prints 1`,
        blankPlaceholder: 'methodName',
        accepted: ['add'],
        hint: '3-letter verb for inserting an item at the end of a list.',
        explanation: '`foods.add("Pizza")` appends to the end of the `ArrayList`. Use `foods.get(0)` to retrieve `"Pizza"`, and `foods.remove(0)` to delete it!',
        modernTip: 'Arrays use `.length`, Strings use `.length()`, and Lists/Maps use `.size()`.'
      },
      {
        id: 'b2_c3',
        shortTitle: 'HashMap',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 130,
        title: 'Key-Value Lookup with HashMap',
        lesson: 'A `HashMap<Key, Value>` is like a dictionary: `.put(key, value)` stores a pair and `.get(key)` looks it up by key. Here keys are `String` names and values are `Integer` — the object form of `int`, needed because `< >` types must be objects, not basic built-in (primitive) types like `int`.',
        prompt: 'What does this print?',
        code: `HashMap<String, Integer> scores = new HashMap<>();
scores.put("Sam", 50);
scores.put("Maya", 90);
scores.put("Sam", 75);
System.out.println(scores.get("Sam"));`,
        options: ['50', '75', '125', 'null'],
        answer: 1,
        explanation: 'Keys in a `HashMap` are unique! Calling `scores.put("Sam", 75)` overwrites Sam\'s old score (`50`) with `75`.',
        modernTip: 'Use `scores.getOrDefault("Alex", 0)` so missing keys return `0` instead of `null`.'
      },
      {
        id: 'b2_c4',
        shortTitle: 'For-Each Loop',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 120,
        title: 'Clean Looping Over Lists',
        lesson: '`List<String>` is a list of text and `List.of(...)` builds one from the items given. When you want every item in a list or array, the enhanced for-each loop reads like plain English: `for (String name : names)` — no counter, no indexes.',
        prompt: 'What single punctuation character separates the item variable from the list?',
        code: `List<String> colors = List.of("Red", "Green", "Blue");
for (String color ___ colors) {
    System.out.println(color);
}`,
        blankPlaceholder: 'symbol',
        accepted: [':'],
        hint: 'It means "in" — two dots stacked vertically.',
        explanation: 'Read `for (String color : colors)` as "for each String `color` IN `colors`". No index math or off-by-one bugs!',
        modernTip: 'Use a classic `for (int i = 0; ...)` only when you actually need the index number `i`.'
      },
      {
        id: 'b2_c5',
        shortTitle: 'try / catch',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 130,
        title: 'Handling Errors Gracefully',
        lesson: 'Risky code goes in `try { ... }`; if it fails, Java jumps to a matching `catch` instead of crashing. `Integer.parseInt("abc")` tries to convert (parse) text into a whole number and signals failure by throwing a `NumberFormatException` — an error object, caught here as `e`.',
        prompt: 'What does this print when given `"abc"`?',
        code: `try {
    int num = Integer.parseInt("abc");
    System.out.println(num);
} catch (NumberFormatException e) {
    System.out.println("Not a number!");
}`,
        options: ['0', 'abc', 'Not a number!', 'Nothing (crashes)'],
        answer: 2,
        explanation: '`Integer.parseInt("abc")` throws `NumberFormatException`. Java immediately jumps into the matching `catch` block and prints `"Not a number!"` safely.',
        modernTip: 'Catch specific exceptions like `NumberFormatException` rather than catching a generic `Exception` everywhere.'
      }
    ],
    boss: {
      id: 'b2_boss',
      shortName: 'Null Phantom',
      title: 'Mini-Boss: Surviving Common Crashes',
      stages: [
        {
          kind: 'mcq',
          lesson: '`null` means "no object here yet". Calling a method on `null` causes the infamous `NullPointerException`.',
          prompt: 'Stage 1/3 — Which line throws `NullPointerException`?',
          code: `String name = null;
System.out.println(name);
System.out.println(name.length());`,
          options: [
            'String name = null;',
            'System.out.println(name);',
            'System.out.println(name.length());',
            'None of them'
          ],
          answer: 2,
          explanation: 'Printing `null` safely outputs the text `"null"`, but calling `name.length()` crashes because there is no String object to ask!'
        },
        {
          kind: 'fill',
          lesson: 'Always guard nullable variables before calling methods on them.',
          prompt: 'Stage 2/3 — Complete the safety check so `.toUpperCase()` only runs when `city` is NOT null.',
          code: `if (city ___ null) {
    System.out.println(city.toUpperCase());
}`,
          blankPlaceholder: 'operator',
          accepted: ['!='],
          hint: 'Two characters meaning "not equal to".',
          explanation: '`!=` checks inequality: `if (city != null)` guarantees it is safe to call methods on `city`.'
        },
        {
          kind: 'mcq',
          lesson: 'Arrays use `.length`, Strings use `.length()`, and `ArrayList` uses `.size()`.',
          prompt: 'Stage 3/3 — How do you check how many items are in an `ArrayList<String> list`?',
          code: `ArrayList<String> list = new ArrayList<>();
list.add("Java");`,
          options: ['list.length', 'list.length()', 'list.size()', 'list.count()'],
          answer: 2,
          explanation: 'All Java Collections (`ArrayList`, `HashSet`, `HashMap`) use `.size()` to report how many elements they hold.'
        }
      ]
    }
  },

  // =========================================================================
  // ISLAND IV: CLEAN CODE & JAVA 8+ GARDEN
  // =========================================================================
  {
    id: 3,
    name: 'Clean Code & Java 8+ Garden',
    shortName: 'IV. Modern Basics',
    tagline: 'Switch • Enums • Interfaces • Lambdas',
    challenges: [
      {
        id: 'b3_c0',
        shortTitle: 'Arrow Switch',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 140,
        title: 'Cleaner Modern switch (Java 14+)',
        lesson: 'A `switch` compares one value against options: here it checks `day` against each `case`, runs the matching one, and `default` covers no match. The modern arrow form `case 6, 7 -> "Weekend"` produces a value (assigned to `type`) and stops there — it never falls through into the next case, so no `break;` is needed.',
        prompt: 'What does this code print?',
        code: `int day = 6;
String type = switch (day) {
    case 6, 7 -> "Weekend";
    default -> "Weekday";
};
System.out.println(type);`,
        options: ['Weekday', 'Weekend', 'Weekend Weekday', 'Compile error'],
        answer: 1,
        explanation: 'You can group matching values with commas (`case 6, 7 ->`) and assign the result straight to a variable — much cleaner than old `if/else` chains!',
        modernTip: 'Arrow `switch` never needs `break;`!'
      },
      {
        id: 'b3_c1',
        shortTitle: 'Enums',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 140,
        title: 'Safe Fixed Choices with enum',
        lesson: 'Instead of error-prone Strings like `"easy"` or `"ESAY"`, use an `enum` to define a fixed set of valid constants.',
        prompt: 'Fill in the keyword to declare `Difficulty` as a fixed set of constants.',
        code: `public ___ Difficulty {
    EASY,
    MEDIUM,
    HARD
}`,
        blankPlaceholder: 'keyword',
        accepted: ['enum'],
        hint: '4-letter keyword short for "enumeration".',
        explanation: 'An `enum` lets the compiler reject typos! You use it as `Difficulty.EASY`, and it pairs super cleanly with `switch`.',
        modernTip: 'Java enums are real classes — they can even have fields, constructors, and methods!'
      },
      {
        id: 'b3_c2',
        shortTitle: 'Interfaces',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 140,
        title: 'Signing a Contract with implements',
        lesson: 'An `interface` is a contract: it lists method signatures — name, inputs, and return type, like `void play();` — with a semicolon instead of a body, saying WHAT must exist but not HOW. A class signs the contract with `implements` and must then write those methods itself.',
        prompt: 'Fill in the keyword so `Guitar` agrees to provide `play()`.',
        code: `interface Playable {
    void play();
}

class Guitar ___ Playable {
    @Override
    public void play() {
        System.out.println("Strum!");
    }
}`,
        blankPlaceholder: 'keyword',
        accepted: ['implements'],
        hint: 'Used for interfaces (whereas `extends` is used for parent classes).',
        explanation: 'Remember: a class `extends` a class, and `implements` an interface! Anything `Playable` can now be stored in a `List<Playable>`.',
        modernTip: 'Interfaces let you swap implementations easily (e.g., `EmailNotifier` vs `SmsNotifier`).'
      },
      {
        id: 'b3_c3',
        shortTitle: 'Lambdas',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 140,
        title: 'Short Functions with Lambdas (->)',
        lesson: 'A lambda is a tiny inline function: `(inputs) -> result`, so `n -> n < 0` tests one number and answers true/false. `removeIf(...)` runs that test on every item and removes the ones where it answers `true`.',
        prompt: 'What does `list.removeIf(n -> n < 0);` do?',
        code: `List<Integer> nums = new ArrayList<>(List.of(4, -2, 7, -5));
nums.removeIf(n -> n < 0);
System.out.println(nums);`,
        options: ['[-2, -5]', '[4, 7]', '[4, -2, 7, -5]', 'Throws an error'],
        answer: 1,
        explanation: 'The lambda `n -> n < 0` returns `true` for negative numbers, so `removeIf` deletes `-2` and `-5`, leaving `[4, 7]`!',
        modernTip: 'If a lambda only calls one existing method, you can shorten it to a method reference like `System.out::println`.'
      },
      {
        id: 'b3_c4',
        shortTitle: 'Streams 101',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 150,
        title: 'Filtering & Transforming with Streams',
        lesson: 'Streams chain data steps like a pipeline: `.stream()` starts it, `.filter(...)` keeps matching items, `.map(...)` transforms each item, and `.toList()` collects the results. `%` gives the remainder after division, so `n % 2 == 0` means "n divides evenly by 2" — n is even.',
        prompt: 'What does this Stream pipeline produce?',
        code: `List<Integer> out = List.of(1, 2, 3, 4).stream()
    .filter(n -> n % 2 == 0)
    .map(n -> n * 10)
    .toList();
System.out.println(out);`,
        options: ['[10, 20, 30, 40]', '[20, 40]', '[2, 4]', '[10, 30]'],
        answer: 1,
        explanation: '`filter` keeps only even numbers (`2` and `4`), then `map` multiplies each by `10` to produce `[20, 40]`!',
        modernTip: 'Streams do NOT modify the original list — they always produce a fresh result.'
      },
      {
        id: 'b3_c5',
        shortTitle: 'var Keyword',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 140,
        title: 'Less Typing with `var` (Java 10+)',
        lesson: 'Java is compiled: code is checked and translated before running, and mistakes found then are compile errors. `var` lets Java work out a local variable type from the right-hand side so you type less — but that type is then fixed; Java stays strictly typed.',
        prompt: 'What happens on the second line below?',
        code: `var name = "Duke";
name = 42;`,
        options: [
          'Works fine — Java becomes dynamically typed',
          'Compile error — `name` is permanently a String',
          'Converts 42 into "42" automatically',
          'Prints null'
        ],
        answer: 1,
        explanation: '`var` only saves typing the type name once; `name` is still locked as a `String` at compile time, so assigning an `int` fails to compile!',
        modernTip: 'Great when the right side is obvious, like `var names = new ArrayList<String>();`.'
      }
    ],
    boss: {
      id: 'b3_boss',
      shortName: 'Legacy Golem',
      title: 'Mini-Boss: Modernizing Classic Java',
      stages: [
        {
          kind: 'fill',
          lesson: 'In modern Java (16+), `.toList()` ends a Stream pipeline and collects into a clean list.',
          prompt: 'Stage 1/3 — Finish the Stream pipeline to keep only names longer than 3 letters.',
          code: `List<String> longNames = names.stream()
    .___(s -> s.length() > 3)
    .toList();`,
          blankPlaceholder: 'methodName',
          accepted: ['filter'],
          hint: '6-letter Stream step that keeps items matching a true/false test.',
          explanation: '`filter(...)` keeps only items where the lambda returns `true`. `map(...)` transforms items instead.'
        },
        {
          kind: 'mcq',
          lesson: 'Enums keep state values crystal-clear and type-safe.',
          prompt: 'Stage 2/3 — What is the best way to represent a traffic light (`RED`, `YELLOW`, `GREEN`) in Java?',
          code: `// Choose the safest representation`,
          options: ['int (0, 1, 2)', 'String ("red", "yellow", "green")', 'enum Light { RED, YELLOW, GREEN }', 'boolean'],
          answer: 2,
          explanation: 'An `enum` makes invalid values impossible at compile time and makes `switch` statements super readable!'
        },
        {
          kind: 'mcq',
          lesson: 'Text blocks (`"""`) let you write multiline JSON or SQL cleanly without messy `\\n` escapes.',
          prompt: 'Stage 3/3 — What delimiter starts and ends a Java 15+ multiline text block?',
          code: `String msg = ???
    Hello
    World!
    ???;`,
          options: ["''' (3 single quotes)", '""" (3 double quotes)', '``` (3 backticks)', '<<<'],
          answer: 1,
          explanation: 'Java text blocks use triple double quotes `"""` (three in a row), so you can write real line breaks instead of `\\n`, the escape code for a new line — handy for SQL, JSON, and HTML.'
        }
      ]
    }
  },

  // =========================================================================
  // ISLAND V: LEVELING UP TO PRO HARBOR
  // =========================================================================
  {
    id: 4,
    name: 'Leveling Up to Pro Harbor',
    shortName: 'V. Road to Pro',
    tagline: 'Records • Optional • StringBuilder • Threads',
    challenges: [
      {
        id: 'b4_c0',
        shortTitle: 'Records Intro',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 150,
        title: 'One-Line Data Classes with record',
        lesson: 'A `record` is a shortcut for a simple data-carrying class: one line gives you the constructor plus read methods, a readable `toString()`, and value-based `equals()` — code you would otherwise write by hand. Its values cannot change after creation (immutable), and you read them as `u.name()`, not `u.getName()`.',
        prompt: 'Complete the declaration for an immutable `User` data class.',
        code: `public ___ User(String name, int age) {}

User u = new User("Sam", 28);
System.out.println(u.name()); // prints Sam`,
        blankPlaceholder: 'keyword',
        accepted: ['record'],
        hint: 'Introduced in Java 16 for simple immutable data carriers.',
        explanation: 'Records auto-generate everything you usually write for DTOs. Notice the accessor is `u.name()` instead of `u.getName()`!',
        modernTip: 'Records are immutable by default — once created, their fields can\'t be changed.'
      },
      {
        id: 'b4_c1',
        shortTitle: 'Optional Intro',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 150,
        title: 'Safer Return Values with Optional',
        lesson: '`Optional<T>` is a wrapper box for a value that might be missing; `T` is a placeholder for the type inside, so `Optional<String>` may hold a String or be empty. `.orElse(fallback)` gives the value if present, otherwise the fallback — forcing callers to plan for the missing case.',
        prompt: 'What does this print?',
        code: `Optional<String> nick = Optional.empty();
System.out.println(nick.orElse("Guest"));`,
        options: ['null', 'Guest', 'Optional.empty', 'Throws NoSuchElementException'],
        answer: 1,
        explanation: 'Because `nick` is empty, `.orElse("Guest")` safely hands back the fallback `"Guest"` instead of risking a `NullPointerException`!',
        modernTip: 'If your fallback is a slow DB/API call, use `.orElseGet(() -> slowCall())` so it only runs when empty.'
      },
      {
        id: 'b4_c2',
        shortTitle: 'StringBuilder',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 150,
        title: 'Building Strings Fast in a Loop',
        lesson: 'Because `String` is immutable, doing `s += word` inside a huge loop creates thousands of throwaway copies. `StringBuilder` modifies one buffer in place! `.append(x)` adds to the end and hands the builder back, so calls can chain: `sb.append(item).append(", ")`.',
        prompt: 'Which class should you use to assemble a big String inside a loop of 10,000 items?',
        code: `var sb = new ???();
for (String item : items) {
    sb.append(item).append(", ");
}`,
        options: ['StringBuilder', 'Integer', 'HashMap', 'Object'],
        answer: 0,
        explanation: '`StringBuilder` keeps growing one internal buffer instead of copying the whole text on every addition, so building a huge string stays fast and uses little memory. When done, `sb.toString()` gives the final `String`.',
        modernTip: 'For joining a simple list with commas, `String.join(", ", items)` is even cleaner!'
      },
      {
        id: 'b4_c3',
        shortTitle: 'Money Math',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 150,
        title: 'Why Not Use `double` for Money?',
        lesson: 'Binary floating-point (`double`) cannot represent `0.1` or `0.2` exactly (`0.1 + 0.2` becomes `0.30000000000000004`!). `float` has the same problem, only worse. Money needs a type that stores decimal digits exactly.',
        prompt: 'What type should professional Java apps use for prices and bank balances?',
        code: `// Calculating exact invoice totals`,
        options: ['double', 'float', 'BigDecimal (created from String)', 'char'],
        answer: 2,
        explanation: '`new BigDecimal("0.1").add(new BigDecimal("0.2"))` gives exact `0.3` with zero rounding surprises!',
        modernTip: 'Always pass a `String` to `new BigDecimal("0.1")`, never a raw `double`.'
      },
      {
        id: 'b4_c4',
        shortTitle: 'try-with-res',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 150,
        title: 'Closing Files Automatically',
        lesson: 'Files and database connections must be closed after use so they don\'t leak. Putting them inside `try (...)` closes them automatically! Here `reader` is an object for reading the file at `path`, one line at a time.',
        prompt: 'What is the main benefit of `try (var reader = Files.newBufferedReader(path)) { ... }`?',
        code: `try (var reader = Files.newBufferedReader(path)) {
    return reader.readLine();
}`,
        options: [
          'It reads the file twice as fast',
          'Java automatically closes `reader` when leaving the block, even if an error occurs',
          'It deletes the file afterward',
          'It ignores all exceptions silently'
        ],
        answer: 1,
        explanation: '**try-with-resources** guarantees Java calls `close()` on the resource in the `try (...)` header when the block ends — normally or because of an error — so files and connections never leak, with no manual cleanup code to forget.',
        modernTip: 'You can open multiple resources separated by semicolons `;` inside the `try (...)` header.'
      },
      {
        id: 'b4_c5',
        shortTitle: 'Threads 101',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 160,
        title: 'Running Work in the Background',
        lesson: 'A thread is a separate path of execution, letting your app do work in the background while the main path continues; Java 21 virtual threads (`Thread.ofVirtual()`) are lightweight threads made for this. You hand it a lambda — the task to run — and launch it with a method whose name means "begin". Afterwards `t.join()` makes the main path wait until that thread finishes.',
        prompt: 'Fill in the method name to launch the thread.',
        code: `Thread t = Thread.ofVirtual().___(() -> {
    System.out.println("Running in parallel!");
});
t.join();`,
        blankPlaceholder: 'methodName',
        accepted: ['start'],
        hint: '5-letter verb meaning "begin running".',
        explanation: 'Calling `.start()` launches the task on a separate thread! (Calling `.run()` directly would just execute it on the current thread.)',
        modernTip: 'Ready for deeper concurrency, GC, and JVM internals? Switch to the **Pro Track** anytime!'
      }
    ],
    boss: {
      id: 'b4_boss',
      shortName: 'Rust Dragon',
      title: 'Final Boss: Ready for the Pro Track!',
      stages: [
        {
          kind: 'mcq',
          lesson: '`List.of(...)` builds a read-only (immutable) list in one line: you can read its items, but not add or remove any afterwards. Records and Streams follow the same modern, readable style.',
          prompt: 'Stage 1/3 — Which line creates a clean, read-only list of three items in Java 9+?',
          code: `// Modern immutable list factory`,
          options: [
            'List.of("a", "b", "c")',
            'new List("a", "b", "c")',
            'List.make["a", "b", "c"]',
            '{"a", "b", "c"}.toList()'
          ],
          answer: 0,
          explanation: '`List.of("a", "b", "c")` creates a compact, immutable list in one line!'
        },
        {
          kind: 'fill',
          lesson: 'Use `equals` to check text equality safely.',
          prompt: 'Stage 2/3 — Fill in the method name to check if two Strings have the exact same text.',
          code: `boolean match = "java".___(input);`,
          blankPlaceholder: 'methodName',
          accepted: ['equals'],
          hint: '6-letter method on every Java object.',
          explanation: '`"java".equals(input)` checks the actual characters AND avoids `NullPointerException` if `input` is `null`.'
        },
        {
          kind: 'mcq',
          lesson: 'Two steps run your program: `javac` compiles `Hello.java` into bytecode in `Hello.class` (instructions for a virtual machine, not your CPU), then the JVM — Java Virtual Machine — executes that bytecode, frees memory of unused objects (garbage collection, GC), and speeds up frequently-run code while it runs (JIT, just-in-time compiling).',
          prompt: 'Stage 3/3 — What is the JVM\'s job when you run a compiled `.class` file?',
          code: `javac Hello.java  ->  Hello.class  ->  java Hello`,
          options: [
            'It edits your source code',
            'It executes your bytecode, manages memory (GC), and optimizes hot code (JIT)',
            'It only checks indentation',
            'It pushes your code to GitHub'
          ],
          answer: 1,
          explanation: 'Your code compiles once to portable bytecode (`.class`). The JVM runs it everywhere, cleans unused objects with Garbage Collection, and speeds up hot loops with the JIT compiler!'
        }
      ]
    }
  }
];

export const BEGINNER_CHEAT_SHEET = [
  {
    tab: 'Java Basics',
    items: [
      { title: 'Hello World Entry Point', code: 'public static void main(String[] args) {\n    System.out.println("Hello!");\n}', note: 'Every runnable Java program starts inside main().' },
      { title: 'Core Types', code: 'int n = 5;  double d = 3.14;  boolean ok = true;\nString s = "Hi";', note: 'Whole numbers, decimals, true/false, and text.' },
      { title: 'Loops', code: 'for (int i = 0; i < 5; i++) { ... }\nfor (String x : items) { ... }', note: 'Counted loop vs friendly for-each loop.' },
      { title: 'Compare Safely', code: 'num == 5      // numbers\n"yes".equals(input)  // Strings!', note: 'Use == for primitives, .equals() for objects/Strings.' }
    ]
  },
  {
    tab: 'Classes & OOP',
    items: [
      { title: 'Create an Object', code: 'Dog d = new Dog("Rex");', note: 'Class = blueprint; new = builds a real object.' },
      { title: 'Inheritance & Override', code: 'class Dog extends Animal {\n    @Override void speak() { ... }\n}', note: 'Child inherits from parent and customizes methods.' },
      { title: 'Interfaces', code: 'class Guitar implements Playable { ... }', note: 'A class extends 1 class, implements many interfaces.' },
      { title: 'Records (Modern DTO)', code: 'record User(String name, int age) {}', note: 'Auto-generates constructor, name(), equals, toString.' }
    ]
  },
  {
    tab: 'Lists & Maps',
    items: [
      { title: 'Sizes Cheatsheet', code: 'arr.length  |  str.length()  |  list.size()', note: 'The #1 classic Java trivia to remember!' },
      { title: 'ArrayList', code: 'var list = new ArrayList<String>();\nlist.add("Java");  list.get(0);', note: 'Flexible list that grows automatically.' },
      { title: 'HashMap', code: 'var map = new HashMap<String, Integer>();\nmap.put("Sam", 90);  map.getOrDefault("A", 0);', note: 'Fast key -> value dictionary.' },
      { title: 'Simple Streams', code: 'list.stream().filter(x -> x > 0).toList();', note: 'Filter, transform with map(), finish with toList().' }
    ]
  },
  {
    tab: 'Safety & Pro Tips',
    items: [
      { title: 'try / catch', code: 'try { Integer.parseInt(s); }\ncatch (NumberFormatException e) { ... }', note: 'Catch specific errors so your app stays alive.' },
      { title: 'try-with-resources', code: 'try (var r = Files.newBufferedReader(p)) { ... }', note: 'Automatically closes files/connections.' },
      { title: 'Optional', code: 'opt.orElse("Default");', note: 'Makes missing values explicit instead of null.' },
      { title: 'Money Math', code: 'new BigDecimal("0.1").add(new BigDecimal("0.2"))', note: 'Avoid double for prices or balances.' }
    ]
  }
];
