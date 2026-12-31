// 45 handcrafted, technically verified Java refresher challenges (Java 8 -> Java 21)
// Organized into 5 Districts: 6 monoliths + 1 three-stage Boss Incident per district.

export const DISTRICTS = [
  // =========================================================================
  // DISTRICT I: SYNTAX & TYPES GROVE
  // =========================================================================
  {
    id: 0,
    name: 'Syntax & Types Grove',
    tagline: 'Primitives • Strings • Java 14+ Syntax',
    challenges: [
      {
        id: 'd0_c0',
        shortTitle: 'Integer Cache',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 120,
        title: 'The Boxed Integer Trap',
        prompt: 'What does this Java code print to stdout?',
        code: `Integer a = 127;
Integer b = 127;
Integer c = 128;
Integer d = 128;

System.out.println((a == b) + ", " + (c == d));`,
        options: [
          'true, true',
          'true, false',
          'false, false',
          'false, true'
        ],
        answer: 1,
        explanation: 'Java caches boxed Integer instances from -128 to 127 (JLS §5.1.7). So a and b point to the same cached object, while c and d are two distinct objects. Always compare boxed primitives with .equals() or Objects.equals().',
        modernTip: 'When doing numeric comparisons with potential nulls, Objects.equals(c, d) avoids NullPointerException.'
      },
      {
        id: 'd0_c1',
        shortTitle: 'String Pool',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 120,
        title: 'String Interning & Concatenation',
        prompt: 'What is printed?',
        code: `String s1 = "java";
String s2 = "ja" + "va";
String part = "va";
String s3 = "ja" + part;

System.out.println((s1 == s2) + ", " + (s1 == s3));`,
        options: [
          'true, true',
          'false, false',
          'true, false',
          'false, true'
        ],
        answer: 2,
        explanation: '"ja" + "va" is a compile-time constant expression, so javac folds it into the literal "java" in the String pool (s1 == s2 is true). Adding a non-final variable (part) concatenates at runtime via StringConcatFactory, allocating a new String on the heap (s1 == s3 is false).',
        modernTip: 'Use .equals() for value equality, and "literal".equals(userInput) (or Objects.equals) to stay null-safe.'
      },
      {
        id: 'd0_c2',
        shortTitle: 'Switch Expr',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 140,
        title: 'Modern Switch Expressions (Java 14+)',
        prompt: 'Complete the switch block branch so it returns 42 from inside the multi-statement block.',
        code: `int score = switch (tier) {
    case "GOLD" -> 100;
    case "SILVER" -> {
        log("Silver bonus applied");
        ___ 42;
    }
    default -> 0;
};`,
        blankPlaceholder: 'keyword',
        accepted: ['yield'],
        hint: 'Not "return" — switch expressions use a dedicated contextual keyword introduced in Java 14.',
        explanation: 'Arrow switch expressions return single values automatically, but when a branch needs a { ... } block, you return its value using `yield`. `return` is only for returning from the enclosing method.',
        modernTip: 'Switch expressions are exhaustive — javac verifies at compile time that you handled every enum value or included `default`.'
      },
      {
        id: 'd0_c3',
        shortTitle: 'Try-Finally',
        typeLabel: 'Spot the Bug',
        kind: 'bug',
        xp: 140,
        title: 'Silent Exception Swallowing',
        prompt: 'Click the line that silently swallows exceptions and forces a bogus return value.',
        code: `public int parsePort(String raw) {
    try {
        return Integer.parseInt(raw);
    } catch (NumberFormatException e) {
        log.warn("Invalid port: {}", raw);
        throw new IllegalArgumentException(e);
    } finally {
        return 8080;
    }
}`,
        bugLine: 7,
        explanation: 'Returning inside a `finally` block abruptly discards BOTH the normal return value from `try` AND any exception thrown from `catch`! Never put `return` or `throw` inside `finally`.',
        modernTip: 'Prefer try-with-resources for AutoCloseable objects so cleanup never masks the root exception.'
      },
      {
        id: 'd0_c4',
        shortTitle: 'Text Blocks',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 130,
        title: 'Type Inference with var',
        prompt: 'What keyword lets Java 10+ infer the local variable type from the initializer?',
        code: `___ ordersByCustomer = new HashMap<Long, List<Order>>();
// Also valid:
// ___ json = """
//     { "status": "ok" }
//     """;`,
        blankPlaceholder: '3-letter keyword',
        accepted: ['var'],
        hint: 'Only usable for local variables with an initializer (never fields, params, or return types).',
        explanation: '`var` performs compile-time local variable type inference — Java is STILL statically typed! It shines when the RHS already names the type clearly, eliminating redundant boilerplate.',
        modernTip: 'Avoid `var` when the RHS obscures the type (e.g., `var result = process();`). Readability beats brevity.'
      },
      {
        id: 'd0_c5',
        shortTitle: 'AutoCloseable',
        typeLabel: 'Architecture',
        kind: 'mcq',
        xp: 140,
        title: 'Try-With-Resources Semantics',
        prompt: 'If both the `try` block AND `close()` throw an exception in try-with-resources, what happens?',
        code: `try (var conn = openConnection()) {
    conn.query(); // throws SQLException("query failed")
} // conn.close() throws IOException("close failed")`,
        options: [
          'IOException replaces SQLException and SQLException is lost',
          'SQLException is thrown, and IOException is attached as a suppressed exception',
          'Both exceptions are merged into a MultiException',
          'The JVM ignores the close() exception completely'
        ],
        answer: 1,
        explanation: 'Unlike manual `try/finally`, try-with-resources preserves the primary exception from the `try` block and attaches the `close()` failure via `addSuppressed()`, readable with `e.getSuppressed()`.',
        modernTip: 'Resources are closed in strict reverse order of declaration (LIFO).'
      }
    ],
    boss: {
      id: 'd0_boss',
      shortName: 'NPE Hydra',
      title: 'Production Incident: Config Loader Meltdown',
      stages: [
        {
          kind: 'mcq',
          prompt: 'Stage 1/3 — A prod service crashes with NullPointerException here when `env` is null. Which idiom fixes it?',
          code: `if (env.equals("prod")) {
    enableStrictMode();
}`,
          options: [
            'if (env == "prod")',
            'if ("prod".equals(env))',
            'if (env.compareTo("prod") == 0)',
            'if (String.valueOf(env) == "prod")'
          ],
          answer: 1,
          explanation: 'Calling `.equals()` on the non-null constant literal `"prod"` prevents NPE when `env` is null. `Objects.equals(env, "prod")` works equally cleanly.'
        },
        {
          kind: 'fill',
          prompt: 'Stage 2/3 — What keyword makes a numeric constant compile-time immutable on a class?',
          code: `public static ___ int MAX_RETRIES = 3;`,
          blankPlaceholder: 'keyword',
          accepted: ['final'],
          hint: 'Prevents reassignment after initialization.',
          explanation: '`public static final` declares a constant. Without `final`, any thread or class could overwrite `MAX_RETRIES` at runtime.'
        },
        {
          kind: 'mcq',
          prompt: 'Stage 3/3 — What does `0.1 + 0.2 == 0.3` evaluate to in Java?',
          code: `double total = 0.1 + 0.2;
System.out.println(total == 0.3);`,
          options: [
            'true (Java rounds doubles automatically)',
            'false (IEEE 754 binary floating-point rounding)',
            'Throws ArithmeticException',
            'Compile error'
          ],
          answer: 1,
          explanation: 'In IEEE 754 double precision, 0.1 + 0.2 is 0.30000000000000004. For money or exact decimals in production Java, ALWAYS use `BigDecimal` constructed from `String` (never `new BigDecimal(0.1)`).'
        }
      ]
    }
  },

  // =========================================================================
  // DISTRICT II: OOP & DESIGN CITADEL
  // =========================================================================
  {
    id: 1,
    name: 'OOP & Design Citadel',
    tagline: 'Records • Sealed Types • SOLID Contracts',
    challenges: [
      {
        id: 'd1_c0',
        shortTitle: 'Java Records',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 150,
        title: 'Immutable Data Carriers (Java 16+)',
        prompt: 'Replace the blank with the keyword that auto-generates constructor, accessors, equals, hashCode, and toString.',
        code: `public ___ Money(BigDecimal amount, String currency) {
    public Money {
        Objects.requireNonNull(amount);
        Objects.requireNonNull(currency);
    }
}`,
        blankPlaceholder: 'keyword',
        accepted: ['record'],
        hint: 'Introduced in Java 16 for transparent immutable DTOs and value objects.',
        explanation: 'A `record` is implicitly `final`, its fields are `private final`, accessors are named `amount()` / `currency()` (no `get` prefix), and the compact constructor validates invariants cleanly.',
        modernTip: 'Records cannot extend another class (they extend `java.lang.Record`), but they CAN implement interfaces!'
      },
      {
        id: 'd1_c1',
        shortTitle: 'Static Hiding',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 150,
        title: 'Overriding vs Static Method Hiding',
        prompt: 'What does this snippet print?',
        code: `class Base {
    static String kind() { return "Base"; }
    String name() { return "Base"; }
}
class Sub extends Base {
    static String kind() { return "Sub"; }
    @Override String name() { return "Sub"; }
}
Base ref = new Sub();
System.out.println(ref.kind() + " / " + ref.name());`,
        options: [
          'Sub / Sub',
          'Base / Sub',
          'Sub / Base',
          'Base / Base'
        ],
        answer: 1,
        explanation: 'Instance methods use dynamic dispatch (runtime type `Sub`), while `static` methods are bound at compile time to the reference type (`Base`). Always invoke static methods on the class name, never a reference.',
        modernTip: 'Always put `@Override` on overridden methods so javac catches accidental hiding or signature typos.'
      },
      {
        id: 'd1_c2',
        shortTitle: 'equals/hashCode',
        typeLabel: 'Spot the Bug',
        kind: 'bug',
        xp: 160,
        title: 'Broken HashMap Key Contract',
        prompt: 'Click the line that violates the Java `equals`/`hashCode` contract and breaks HashSet/HashMap lookups.',
        code: `class UserId {
    private final String id;
    UserId(String id) { this.id = id; }
    @Override public boolean equals(Object o) {
        return o instanceof UserId u && id.equals(u.id);
    }
    @Override public int hashCode() {
        return System.identityHashCode(this);
    }
}`,
        bugLine: 7,
        explanation: 'If two `UserId` objects are `.equals()`, they MUST return the exact same `hashCode()`. Using `System.identityHashCode(this)` returns memory-identity hashes, so `new UserId("a")` cannot find another `new UserId("a")` in a HashMap!',
        modernTip: 'Return `Objects.hash(id)` (or `id.hashCode()`), or simply declare `record UserId(String id) {}`.'
      },
      {
        id: 'd1_c3',
        shortTitle: 'Sealed Classes',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 160,
        title: 'Closed Type Hierarchies (Java 17+)',
        prompt: 'Complete the declaration restricting which subtypes may implement `PaymentResult`.',
        code: `public ___ interface PaymentResult
    permits Approved, Declined, Pending {}

public record Approved(String txId) implements PaymentResult {}
public record Declined(String reason) implements PaymentResult {}
public record Pending(Instant retryAt) implements PaymentResult {}`,
        blankPlaceholder: 'keyword',
        accepted: ['sealed'],
        hint: 'Pairs with `permits` to enable exhaustive pattern-matching switches.',
        explanation: '`sealed` classes/interfaces let you model algebraic sum types (ADTs) in Java! Only the types listed in `permits` may extend or implement them, allowing javac to verify exhaustive `switch` expressions without a catch-all `default`.',
        modernTip: 'Every permitted subtype must explicitly declare itself `final`, `sealed`, or `non-sealed`.'
      },
      {
        id: 'd1_c4',
        shortTitle: 'Interface vs Abs',
        typeLabel: 'Architecture',
        kind: 'mcq',
        xp: 150,
        title: 'Abstract Class vs Interface (Java 9+)',
        prompt: 'Which capability does an `abstract class` have that a Java `interface` still does NOT?',
        options: [
          'Default method implementations',
          'Private helper methods',
          'Mutable instance fields and constructors',
          'Static factory methods'
        ],
        answer: 2,
        explanation: 'Modern interfaces support `default`, `static`, and `private` methods (since Java 8/9). However, interfaces cannot declare mutable instance state or constructors — every field in an interface is implicitly `public static final`.',
        modernTip: 'Prefer composition + interfaces for API contracts; reserve abstract classes for sharing real internal state across a tight hierarchy.'
      },
      {
        id: 'd1_c5',
        shortTitle: 'Defensive Copy',
        typeLabel: 'Spot the Bug',
        kind: 'bug',
        xp: 160,
        title: 'Leaky Immutability in Constructor',
        prompt: 'Click the line that lets external callers mutate this supposedly immutable `Order`.',
        code: `public final class Order {
    private final List<Item> items;
    public Order(List<Item> items) {
        this.items = items;
    }
    public List<Item> items() {
        return items;
    }
}`,
        bugLine: 3,
        explanation: 'Storing the caller\'s mutable `List` reference directly allows them to run `rawList.add(evil)` after constructing `Order`. Use `this.items = List.copyOf(items);` (Java 10+) which makes a truly unmodifiable defensive copy!',
        modernTip: '`List.copyOf()` avoids copying if the input is already an unmodifiable `List.of(...)` instance.'
      }
    ],
    boss: {
      id: 'd1_boss',
      shortName: 'Fragile Hierarchy',
      title: 'Production Incident: God-Class Refactor',
      stages: [
        {
          kind: 'mcq',
          prompt: 'Stage 1/3 — A subclass overrides a method and throws `UnsupportedOperationException`. Which SOLID principle is broken?',
          code: `class ReadOnlyStorage extends Storage {
    @Override public void write(byte[] data) {
        throw new UnsupportedOperationException();
    }
}`,
          options: [
            'Single Responsibility Principle (SRP)',
            'Liskov Substitution Principle (LSP)',
            'Dependency Inversion Principle (DIP)',
            'Singleton Pattern'
          ],
          answer: 1,
          explanation: 'LSP says any subtype must be safely substitutable for its base type without surprising callers. Split into `ReadableStorage` and `WritableStorage` interfaces instead.'
        },
        {
          kind: 'mcq',
          prompt: 'Stage 2/3 — In a Java `record Point(int x, int y) {}`, what is the generated getter name for `x`?',
          code: `Point p = new Point(3, 4);`,
          options: ['p.getX()', 'p.x()', 'p.fetchX()', 'Both getX() and x()'],
          answer: 1,
          explanation: 'Records use bare component accessor names (`p.x()`, `p.y()`), NOT JavaBeans `getX()`.'
        },
        {
          kind: 'fill',
          prompt: 'Stage 3/3 — What annotation ensures a functional interface can only have one abstract method?',
          code: `@___
public interface PriceRule {
    BigDecimal apply(BigDecimal base);
}`,
          blankPlaceholder: 'AnnotationName',
          accepted: ['FunctionalInterface'],
          hint: 'Two words in PascalCase: Functional + Interface.',
          explanation: '`@FunctionalInterface` tells javac to fail compilation if someone later adds a second abstract method, protecting lambda callers.'
        }
      ]
    }
  },

  // =========================================================================
  // DISTRICT III: COLLECTIONS & STREAMS FOUNDRY
  // =========================================================================
  {
    id: 2,
    name: 'Collections & Streams Foundry',
    tagline: 'HashMap • Streams • Optional • Immutability',
    challenges: [
      {
        id: 'd2_c0',
        shortTitle: 'Lazy Streams',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 160,
        title: 'Stream Laziness & Short-Circuiting',
        prompt: 'What gets printed?',
        code: `Stream.of("a", "bb", "ccc", "dddd")
    .filter(s -> {
        System.out.print(s + " ");
        return s.length() >= 3;
    })
    .map(String::toUpperCase)
    .findFirst();`,
        options: [
          'a bb ccc dddd ',
          'a bb ccc ',
          'ccc ',
          'Nothing is printed'
        ],
        answer: 1,
        explanation: 'Streams are LAZY and vertical (element-by-element). As soon as `"ccc"` passes `filter`, `findFirst()` short-circuits and never touches `"dddd"`. Without a terminal operation, nothing runs at all!',
        modernTip: 'Never mutate external state inside `filter`/`map` — this snippet only prints to prove lazy execution.'
      },
      {
        id: 'd2_c1',
        shortTitle: 'HashMap Tree',
        typeLabel: 'Architecture',
        kind: 'mcq',
        xp: 160,
        title: 'HashMap Internals (Java 8+)',
        prompt: 'What happens inside a `HashMap` bucket when too many keys collide (threshold 8, table capacity ≥ 64)?',
        code: `Map<BadKey, String> map = new HashMap<>();`,
        options: [
          'It throws HashCollisionException',
          'It converts the bucket linked list into a balanced Red-Black Tree (O(log n))',
          'It silently overwrites the oldest colliding key',
          'It switches the entire map to a TreeMap'
        ],
        answer: 1,
        explanation: 'Since Java 8 (JEP 180), heavily colliding buckets "treeify" from a linked list (O(n)) into a Red-Black Tree (O(log n)) once the bucket reaches 8 nodes and capacity ≥ 64, defending against hash-flooding DoS attacks.',
        modernTip: 'Remember: `HashMap` is NOT thread-safe. For concurrent reads/writes, use `ConcurrentHashMap`.'
      },
      {
        id: 'd2_c2',
        shortTitle: 'toMap Trap',
        typeLabel: 'Spot the Bug',
        kind: 'bug',
        xp: 170,
        title: 'Duplicate Key Bomb in Production',
        prompt: 'Click the line that throws `IllegalStateException: Duplicate key` in production when two users share a city.',
        code: `public Map<String, String> cityToUser(List<User> users) {
    return users.stream()
        .collect(Collectors.toMap(
            User::city,
            User::name
        ));
}`,
        bugLine: 2,
        explanation: 'The 2-arg `Collectors.toMap()` throws `IllegalStateException` on ANY duplicate key (and `NullPointerException` if any value is null!). Pass a merge function `(a, b) -> a`, or use `Collectors.groupingBy(User::city)`.',
        modernTip: 'In Java 16+, `.toList()` replaces `.collect(Collectors.toList())` and returns an unmodifiable list.'
      },
      {
        id: 'd2_c3',
        shortTitle: 'groupingBy',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 160,
        title: 'Grouping Streams into a Map',
        prompt: 'Complete the `Collectors` factory method to group orders by their status.',
        code: `Map<Status, List<Order>> byStatus = orders.stream()
    .collect(Collectors.___(Order::status));`,
        blankPlaceholder: 'methodName',
        accepted: ['groupingBy'],
        hint: 'Takes a classifier function and returns a Collector<T, ?, Map<K, List<T>>>.',
        explanation: '`Collectors.groupingBy(classifier)` is the workhorse for pivoting data. It even accepts downstream collectors like `Collectors.counting()` or `Collectors.mapping(...)`!',
        modernTip: 'Need an insertion-ordered map? Use `Collectors.groupingBy(fn, LinkedHashMap::new, Collectors.toList())`.'
      },
      {
        id: 'd2_c4',
        shortTitle: 'List.of Rules',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 150,
        title: 'Factory Collections (`List.of`)',
        prompt: 'What happens when this line executes?',
        code: `List<String> tags = List.of("java", null, "jvm");`,
        options: [
          'Creates an immutable list containing a null element',
          'Throws NullPointerException immediately',
          'Silently filters out the null element',
          'Creates a mutable ArrayList'
        ],
        answer: 1,
        explanation: '`List.of`, `Set.of`, and `Map.of` (Java 9+) explicitly reject `null` elements, keys, and values with `NullPointerException`, and throw `UnsupportedOperationException` on `.add()` / `.remove()`.',
        modernTip: 'If you legitimately need null elements, use `Arrays.asList(...)` wrapped in `Collections.unmodifiableList(...)`.'
      },
      {
        id: 'd2_c5',
        shortTitle: 'Optional Trap',
        typeLabel: 'Architecture',
        kind: 'mcq',
        xp: 160,
        title: '`orElse()` vs `orElseGet()`',
        prompt: 'Why is `opt.orElse(expensiveDbCall())` often a sneaky production performance bug?',
        code: `User u = cache.find(id)
    .orElse(loadFromDatabase(id));`,
        options: [
          'orElse() never works on cached Optionals',
          'loadFromDatabase(id) is ALWAYS executed eagerly, even when the Optional is present!',
          'orElse() runs the fallback on a separate thread',
          'orElse() throws NoSuchElementException on empty'
        ],
        answer: 1,
        explanation: 'Java evaluates method arguments eagerly BEFORE calling `orElse()`. So `loadFromDatabase(id)` hits the DB even on a 100% cache hit! Use `opt.orElseGet(() -> loadFromDatabase(id))` so the Supplier only runs when empty.',
        modernTip: 'Use `orElse(constant)` ONLY for cheap pre-computed values like `""`, `0`, or `List.of()`.'
      }
    ],
    boss: {
      id: 'd2_boss',
      shortName: 'CME Kraken',
      title: 'Production Incident: ConcurrentModificationException',
      stages: [
        {
          kind: 'mcq',
          prompt: 'Stage 1/3 — Removing elements inside a for-each loop crashes with ConcurrentModificationException. Cleanest modern fix?',
          code: `for (Session s : sessions) {
    if (s.isExpired()) sessions.remove(s);
}`,
          options: [
            'Wrap the loop in try/catch',
            'Use sessions.removeIf(Session::isExpired);',
            'Sort sessions first',
            'Convert to a LinkedList'
          ],
          answer: 1,
          explanation: '`Collection.removeIf(Predicate)` (Java 8+) safely removes matching elements in O(n) for `ArrayList` — much cleaner and faster than manually using an Iterator!'
        },
        {
          kind: 'fill',
          prompt: 'Stage 2/3 — Which Stream operation flattens `Stream<List<Item>>` into `Stream<Item>`?',
          code: `List<Item> all = orders.stream()
    .___(order -> order.items().stream())
    .toList();`,
          blankPlaceholder: 'methodName',
          accepted: ['flatMap'],
          hint: 'Maps each element to a Stream and concatenates them.',
          explanation: '`flatMap` flattens nested collections/streams into a single stream, avoiding `Stream<Stream<Item>>`.'
        },
        {
          kind: 'mcq',
          prompt: 'Stage 3/3 — Which method atomically computes & inserts a missing entry in a `ConcurrentHashMap`?',
          code: `cache.???(userId, id -> fetchProfile(id));`,
          options: ['putIfAbsent', 'computeIfAbsent', 'getOrDefault', 'merge'],
          answer: 1,
          explanation: '`computeIfAbsent(key, mappingFn)` runs the loader lazily ONLY when the key is missing and does so atomically per key bucket in `ConcurrentHashMap`.'
        }
      ]
    }
  },

  // =========================================================================
  // DISTRICT IV: CONCURRENCY & VIRTUAL THREADS SPIRE
  // =========================================================================
  {
    id: 3,
    name: 'Concurrency & VThreads Spire',
    tagline: 'JMM • Atomics • CompletableFuture • Java 21',
    challenges: [
      {
        id: 'd3_c0',
        shortTitle: 'volatile Trap',
        typeLabel: 'Spot the Bug',
        kind: 'bug',
        xp: 180,
        title: '`volatile` Does NOT Make `++` Atomic',
        prompt: 'Click the line that loses updates under multi-threaded load even though `count` is `volatile`.',
        code: `public class HitCounter {
    private volatile int count = 0;

    public void recordHit() {
        count++;
    }
    public int get() { return count; }
}`,
        bugLine: 4,
        explanation: '`volatile` guarantees visibility & ordering across threads, NOT atomicity! `count++` is three separate steps: READ → INCREMENT → WRITE, so two threads overwrite each other. Use `AtomicInteger` (or `LongAdder` under high contention).',
        modernTip: 'Under heavy write contention, `LongAdder` stripes counters across cells and dramatically outperforms `AtomicLong`.'
      },
      {
        id: 'd3_c1',
        shortTitle: 'Virtual Threads',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 180,
        title: 'Project Loom Virtual Threads (Java 21)',
        prompt: 'Complete the Java 21 Executor factory method for massive I/O concurrency (one lightweight virtual thread per task).',
        code: `try (var executor = Executors.new___PerTaskExecutor()) {
    urls.forEach(url -> executor.submit(() -> fetch(url)));
}`,
        blankPlaceholder: 'PascalCase phrase',
        accepted: ['VirtualThread'],
        hint: 'Two words: Virtual + Thread.',
        explanation: '`Executors.newVirtualThreadPerTaskExecutor()` lets you write clean, blocking, thread-per-request code that scales to millions of concurrent I/O operations on just a few OS carrier threads!',
        modernTip: 'Never pool virtual threads — they are cheap (~1 KB) to create per task. Limit concurrency to downstream DBs using a `Semaphore`.'
      },
      {
        id: 'd3_c2',
        shortTitle: 'Deadlock Fix',
        typeLabel: 'Architecture',
        kind: 'mcq',
        xp: 180,
        title: 'Classic Bank Transfer Deadlock',
        prompt: 'Thread 1 runs `transfer(A, B)` while Thread 2 runs `transfer(B, A)` and both hang forever. Best fix?',
        code: `void transfer(Account from, Account to, int amt) {
    synchronized (from) {
        synchronized (to) {
            from.debit(amt);
            to.credit(amt);
        }
    }
}`,
        options: [
          'Mark `amt` as `volatile`',
          'Always acquire locks in a consistent global order (e.g., sorted by account ID)',
          'Increase JVM heap size with -Xmx',
          'Replace `synchronized` with `Thread.sleep(10)`'
        ],
        answer: 1,
        explanation: 'Deadlocks require circular wait. Ordering locks deterministically (e.g., lock the smaller `accountId` first) eliminates circular wait completely!',
        modernTip: 'With `ReentrantLock.tryLock(timeout)`, you can also back off cleanly instead of hanging forever.'
      },
      {
        id: 'd3_c3',
        shortTitle: 'CF Async',
        typeLabel: 'Output Prediction',
        kind: 'mcq',
        xp: 180,
        title: '`CompletableFuture`: `thenApply` vs `thenCompose`',
        prompt: 'When `loadUser(id)` returns `CompletableFuture<User>` and `loadOrders(user)` returns `CompletableFuture<List<Order>>`, which combinator avoids nested `CompletableFuture<CompletableFuture<...>>`?',
        code: `CompletableFuture<List<Order>> orders = loadUser(id)
    .???(user -> loadOrders(user));`,
        options: ['thenApply', 'thenCompose', 'thenAccept', 'thenRun'],
        answer: 1,
        explanation: '`thenCompose` is the monadic `flatMap` for `CompletableFuture` — it unwraps the returned async stage cleanly. `thenApply` is for synchronous transformations (like `map`).',
        modernTip: 'Watch out: the default `CompletableFuture` async pool is `ForkJoinPool.commonPool()`, which is sized for CPU cores — pass a dedicated executor for blocking I/O!'
      },
      {
        id: 'd3_c4',
        shortTitle: 'Thread Pinning',
        typeLabel: 'Architecture',
        kind: 'mcq',
        xp: 190,
        title: 'Virtual Thread Pinning (Java 21)',
        prompt: 'Why should Java 21 apps prefer `ReentrantLock` over `synchronized` around blocking I/O inside Virtual Threads?',
        code: `synchronized (lock) {
    httpClient.send(req, BodyHandlers.ofString());
}`,
        options: [
          '`synchronized` does not compile with Virtual Threads',
          'In Java 21, blocking I/O inside `synchronized` pins the OS carrier thread, hurting scalability',
          '`ReentrantLock` uses less RAM than a boolean',
          '`synchronized` disables Garbage Collection'
        ],
        answer: 1,
        explanation: 'In Java 21, holding a monitor lock (`synchronized`) while performing blocking I/O pins the virtual thread to its OS carrier thread so no other virtual thread can mount on it. Replacing it with `ReentrantLock` allows clean unmounting. (Note: JEP 491 in Java 24 lifts this restriction!)',
        modernTip: 'Diagnose pinning in Java 21 with `-Djdk.tracePinnedThreads=full`.'
      },
      {
        id: 'd3_c5',
        shortTitle: 'Atomic CAS',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 170,
        title: 'Lock-Free Updates with Compare-And-Swap',
        prompt: 'Fill in the `AtomicReference` method that atomically replaces a value only if it equals `expected`.',
        code: `AtomicReference<State> ref = new AtomicReference<>(State.IDLE);
boolean won = ref.___(State.IDLE, State.RUNNING);`,
        blankPlaceholder: 'methodName',
        accepted: ['compareAndSet'],
        hint: 'Abbreviated CAS: compare + And + Set.',
        explanation: '`compareAndSet(expected, newValue)` maps directly to a CPU atomic CAS instruction — zero OS mutex overhead and deadlock-free!',
        modernTip: 'For complex retries, `ref.updateAndGet(cur -> ...)` wraps the CAS retry loop cleanly.'
      }
    ],
    boss: {
      id: 'd3_boss',
      shortName: 'Race Sentinel',
      title: 'Production Incident: Hung Thread Pool',
      stages: [
        {
          kind: 'mcq',
          prompt: 'Stage 1/3 — A `ThreadPoolExecutor` queue grows unboundedly until `OutOfMemoryError`. Which factory silently uses an unbounded `LinkedBlockingQueue`?',
          code: `ExecutorService pool = Executors.???;`,
          options: [
            'newFixedThreadPool(8)',
            'newWorkStealingPool()',
            'newVirtualThreadPerTaskExecutor()',
            'new ThreadPoolExecutor(..., new ArrayBlockingQueue<>(500))'
          ],
          answer: 0,
          explanation: 'Both `Executors.newFixedThreadPool()` and `newSingleThreadExecutor()` back onto an UNBOUNDED `LinkedBlockingQueue`! In production, construct `new ThreadPoolExecutor(...)` with a bounded queue and explicit rejection policy.'
        },
        {
          kind: 'fill',
          prompt: 'Stage 2/3 — What keyword makes a `boolean running = true;` stop-flag immediately visible to worker threads?',
          code: `private ___ boolean running = true;`,
          blankPlaceholder: 'keyword',
          accepted: ['volatile'],
          hint: 'Guarantees cross-thread visibility via happens-before edge.',
          explanation: 'Without `volatile`, the JIT compiler may hoist `while (running)` into `if (running) while (true)` and the worker thread will never stop!'
        },
        {
          kind: 'mcq',
          prompt: 'Stage 3/3 — You need to run 3 independent microservice calls in parallel and wait for ALL of them to finish. Best `CompletableFuture` helper?',
          code: `CompletableFuture.???(f1, f2, f3).join();`,
          options: ['anyOf', 'allOf', 'race', 'sequence'],
          answer: 1,
          explanation: '`CompletableFuture.allOf(f1, f2, f3)` returns a future that completes when every supplied future finishes. Always add `.orTimeout(...)` in production!'
        }
      ]
    }
  },

  // =========================================================================
  // DISTRICT V: JVM, GC & PRODUCTION CORE
  // =========================================================================
  {
    id: 4,
    name: 'JVM, GC & Production Core',
    tagline: 'Heap • G1/ZGC • Pattern Matching • Debugging',
    challenges: [
      {
        id: 'd4_c0',
        shortTitle: 'Pattern Match',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 190,
        title: 'Pattern Matching for Switch (Java 21)',
        prompt: 'Complete the guarded pattern matching syntax in Java 21 switch (keyword between the binding variable and the condition).',
        code: `String describe(Object obj) {
    return switch (obj) {
        case String s ___ s.length() > 10 -> "long string";
        case String s -> "short string";
        case null -> "nothing";
        default -> "other";
    };
}`,
        blankPlaceholder: 'keyword',
        accepted: ['when'],
        hint: 'English word meaning "at the time / provided that" (4 letters).',
        explanation: 'Java 21 finalized Pattern Matching for `switch` (JEP 441), including `when` guard clauses and direct `case null` handling! Combine it with `sealed` interfaces and `record` patterns for crystal-clear domain logic.',
        modernTip: 'Order matters: put the more specific guarded case (`case String s when ...`) before the unguarded `case String s`.'
      },
      {
        id: 'd4_c1',
        shortTitle: 'Heap vs Stack',
        typeLabel: 'Architecture',
        kind: 'mcq',
        xp: 180,
        title: 'JVM Memory Regions',
        prompt: 'Where are loaded class metadata & static method bytecode stored in Java 8+ (replacing PermGen)?',
        code: `// Crash log clue:
// java.lang.OutOfMemoryError: ???`,
        options: ['Young Gen (Eden)', 'Metaspace (native memory)', 'Thread Stack', 'Code Cache only'],
        answer: 1,
        explanation: 'Java 8 replaced fixed-size PermGen with **Metaspace**, allocated in native OS memory (bounded with `-XX:MaxMetaspaceSize`). Local primitives & stack frames live on each thread\'s Stack; object instances live on the Heap.',
        modernTip: 'A Metaspace leak in prod usually means dynamic class generation or un-collected ClassLoaders during hot reloads.'
      },
      {
        id: 'd4_c2',
        shortTitle: 'Static Leak',
        typeLabel: 'Spot the Bug',
        kind: 'bug',
        xp: 190,
        title: 'Memory Leak in a Garbage-Collected Language',
        prompt: 'Click the line that causes an unbounded heap memory leak even though Java has a GC.',
        code: `public class AuditService {
    private static final List<Event> HISTORY = new ArrayList<>();

    public void record(Event e) {
        HISTORY.add(e);
        publishToKafka(e);
    }
}`,
        bugLine: 4,
        explanation: 'A `static final` collection is a GC root! Everything added to `HISTORY` stays strongly reachable for the entire lifetime of the JVM, eventually triggering `OutOfMemoryError: Java heap space`.',
        modernTip: 'Cap in-memory buffers with a ring buffer, Caffeine cache with `maximumSize` / TTL, or stream directly to Kafka without retaining references.'
      },
      {
        id: 'd4_c3',
        shortTitle: 'G1 vs ZGC',
        typeLabel: 'Architecture',
        kind: 'mcq',
        xp: 190,
        title: 'Choosing a Modern Garbage Collector',
        prompt: 'Your low-latency payment API runs on a 64 GB heap in Java 21 and must keep GC pauses under ~1 ms. Which collector fits best?',
        code: `// JVM flags selection for ultra-low tail latency`,
        options: [
          'SerialGC (-XX:+UseSerialGC)',
          'ParallelGC (-XX:+UseParallelGC)',
          'Generational ZGC (-XX:+UseZGC -XX:+ZGenerational)',
          'Disable GC completely'
        ],
        answer: 2,
        explanation: 'Generational ZGC (added in Java 21, JEP 439) delivers sub-millisecond pause times largely independent of heap size (multi-GB to TB!). G1GC is the awesome balanced default; ParallelGC maximizes pure batch throughput.',
        modernTip: 'Always enable GC logging (`-Xlog:gc*`) in production before tuning any flag!'
      },
      {
        id: 'd4_c4',
        shortTitle: 'ClassLoading',
        typeLabel: 'Architecture',
        kind: 'mcq',
        xp: 190,
        title: '`ClassNotFoundException` vs `NoClassDefFoundError`',
        prompt: 'A service compiles cleanly, deploys, and suddenly throws `NoClassDefFoundError`. What is the classic root cause?',
        code: `java.lang.NoClassDefFoundError: com/acme/Foo`,
        options: [
          'A typo in a dynamic Class.forName("...") string',
          'The class existed at compile time, but is missing or failed static init at runtime',
          'The method had too many parameters',
          'The CPU ran out of registers'
        ],
        answer: 1,
        explanation: '`ClassNotFoundException` (checked) happens on dynamic loads (`Class.forName`). `NoClassDefFoundError` (Error) means javac saw the class at compile time, but at runtime either the JAR is missing or the class\'s static initializer threw an exception earlier!',
        modernTip: 'Always inspect the FIRST error in logs — a failed `static {}` block causes `ExceptionInInitializerError` first, followed by `NoClassDefFoundError` on every later call.'
      },
      {
        id: 'd4_c5',
        shortTitle: 'Record Pattern',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 200,
        title: 'Deconstructing Records in Java 21',
        prompt: 'What keyword checks a type AND binds its deconstructed components in an `if` condition?',
        code: `record Point(int x, int y) {}

if (shape ___ Point(int x, int y)) {
    System.out.println(x + y);
}`,
        blankPlaceholder: 'keyword',
        accepted: ['instanceof'],
        hint: 'Classic Java type-check operator supercharged with pattern matching.',
        explanation: 'Java 21 Record Patterns (JEP 440) let `instanceof` and `switch` directly destructure nested records — zero manual casting or boilerplate getters!',
        modernTip: 'This works nested too: `case Line(Point(int x1, int y1), Point(int x2, int y2)) -> ...`.'
      }
    ],
    boss: {
      id: 'd4_boss',
      shortName: 'OOM Leviathan',
      title: 'Production Incident: 3 AM Sev-1 Outage',
      stages: [
        {
          kind: 'mcq',
          prompt: 'Stage 1/3 — A container with 2 GB RAM gets OOM-killed by Kubernetes even though `-Xmx1600m` is set. Most common reason?',
          code: `RSS memory > 2048 MB while Heap usage is only 1100 MB`,
          options: [
            'GC stopped freeing strings',
            'Total JVM memory = Heap + Metaspace + Thread Stacks + Direct Buffers + Code Cache',
            'Java ignores -Xmx on Linux',
            'String.intern() uses GPU memory'
          ],
          answer: 1,
          explanation: 'Heap (`-Xmx`) is only part of JVM footprint! Leave ~25–30% headroom in container limits for Metaspace, thread stacks (`-Xss`), Netty direct ByteBuffers, and GC overhead. Track with `-XX:NativeMemoryTracking=summary`.'
        },
        {
          kind: 'mcq',
          prompt: 'Stage 2/3 — Which JDK tool captures a live low-overhead (<1%) production CPU, allocation & lock profile?',
          code: `jcmd <pid> ???.start duration=60s filename=prod.jfr`,
          options: ['JFR (Java Flight Recorder)', 'javadoc', 'javap', 'jarsigner'],
          answer: 0,
          explanation: 'Java Flight Recorder (JFR) is built right into the JDK, completely free for production since Java 11, and gives you flame graphs, GC pauses, allocation hotspots, and thread pinning events!'
        },
        {
          kind: 'fill',
          prompt: 'Stage 3/3 — What flag automatically captures a heap dump the instant an `OutOfMemoryError` occurs?',
          code: `-XX:+___OnOutOfMemoryError`,
          blankPlaceholder: 'FlagPrefix',
          accepted: ['HeapDump'],
          hint: 'Two words: Heap + Dump.',
          explanation: '`-XX:+HeapDumpOnOutOfMemoryError` (paired with `-XX:HeapDumpPath=/tmp/dump.hprof`) lets you open the exact leak in Eclipse MAT or VisualVM after a crash!'
        }
      ]
    }
  }
];

export const CHEAT_SHEET = [
  {
    tab: 'Modern Syntax',
    items: [
      { title: 'Records (Java 16)', code: 'record User(long id, String name) {}', note: 'Immutable DTO, auto equals/hashCode/toString.' },
      { title: 'Switch Expressions (14)', code: 'int x = switch (k) { case A -> 1; default -> { yield 2; } };', note: 'Exhaustive & returns values without fall-through.' },
      { title: 'Sealed Types (17)', code: 'sealed interface Res permits Ok, Err {}', note: 'Closed hierarchies for safe domain modeling.' },
      { title: 'Pattern Matching (21)', code: 'case String s when s.length() > 3 -> s.trim();', note: 'Guard clauses, record destructuring & case null.' },
      { title: 'Text Blocks (15)', code: 'String sql = """\n  SELECT * FROM orders\n  WHERE id = ?\n""";', note: 'Clean multiline SQL/JSON without escaped quotes.' }
    ]
  },
  {
    tab: 'Collections & Streams',
    items: [
      { title: 'Immutable Factories', code: 'List.of(1,2)  Set.of("a")  Map.of("k", 1)', note: 'Rejects nulls; throws on mutation. Copy with List.copyOf().' },
      { title: 'Stream.toList() (16)', code: 'list.stream().filter(...).map(...).toList();', note: 'Concise unmodifiable list result.' },
      { title: 'Safe Collectors.toMap', code: 'Collectors.toMap(U::id, U::name, (a, b) -> a)', note: 'Always pass a merge fn when duplicates can occur!' },
      { title: 'Optional Discipline', code: 'opt.orElseGet(this::loadFromDb);', note: 'Use orElseGet() for lazy fallbacks, never eager orElse(call()).' },
      { title: 'Safe Removal', code: 'sessions.removeIf(Session::isExpired);', note: 'Replaces error-prone loop deletion.' }
    ]
  },
  {
    tab: 'Concurrency & Loom',
    items: [
      { title: 'Virtual Threads (21)', code: 'Executors.newVirtualThreadPerTaskExecutor()', note: 'Create per I/O task; never pool them.' },
      { title: 'volatile vs Atomic', code: 'volatile = visibility | AtomicInteger = atomic', note: 'count++ on volatile is STILL a race condition!' },
      { title: 'Pinning Tip (21)', code: 'Prefer ReentrantLock over synchronized around I/O', note: 'Prevents pinning carrier threads in Java 21.' },
      { title: 'Bounded Pools', code: 'new ThreadPoolExecutor(..., new ArrayBlockingQueue<>(500))', note: 'Avoid unbounded newFixedThreadPool in prod.' },
      { title: 'CompletableFuture', code: 'thenApply = sync map | thenCompose = async flatMap', note: 'Always pass a dedicated executor for blocking I/O.' }
    ]
  },
  {
    tab: 'JVM & Prod Flags',
    items: [
      { title: 'Modern GCs', code: 'G1GC (default) | -XX:+UseZGC -XX:+ZGenerational', note: 'Gen ZGC gives <1ms pauses on multi-GB heaps.' },
      { title: 'OOM Diagnostics', code: '-XX:+HeapDumpOnOutOfMemoryError', note: 'Analyze in Eclipse MAT / VisualVM.' },
      { title: 'Live Profiling', code: 'jcmd <pid> JFR.start duration=60s filename=p.jfr', note: '<1% overhead built into JDK 11+.' },
      { title: 'Exact Money Math', code: 'new BigDecimal("0.1").add(new BigDecimal("0.2"))', note: 'Never use double or new BigDecimal(double).' },
      { title: 'equals/hashCode', code: 'Equal objects MUST share the same hashCode()', note: 'Broken contract destroys HashMap/HashSet.' }
    ]
  }
];

export const RANKS = [
  { minXp: 0, title: 'Rusty Dev', color: '#94a3b8' },
  { minXp: 450, title: 'Junior Java Dev', color: '#34d399' },
  { minXp: 1100, title: 'Mid-Level Engineer', color: '#38bdf8' },
  { minXp: 2100, title: 'Senior Engineer', color: '#f59e0b' },
  { minXp: 3200, title: 'Staff Engineer', color: '#a78bfa' },
  { minXp: 4400, title: 'Principal Architect', color: '#fb7185' }
];
