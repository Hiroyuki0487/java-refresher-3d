// Full-Stack Java Track (30 monoliths + 5 three-stage bosses = 45 challenges)
// Covers REST & HTTP, Spring Boot, SQL & JPA, Frontend/React API integration, Auth, Testing & Docker.
// Every challenge includes a concise beginner-friendly `lesson` banner before answering.

export const FULLSTACK_DISTRICTS = [
  // =========================================================================
  // ISLAND I: REST & HTTP PORT
  // =========================================================================
  {
    id: 0,
    name: 'REST & HTTP Port',
    shortName: 'I. REST & HTTP',
    tagline: 'HTTP Verbs • Status Codes • Spring REST',
    challenges: [
      {
        id: 'fs0_c0',
        shortTitle: 'HTTP Verbs',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 120,
        title: 'Picking the Right HTTP Method',
        filename: 'api-routes.http',
        lesson: 'In REST APIs, `GET` reads data, `POST` creates new data, `PUT`/`PATCH` updates existing data, and `DELETE` removes data.',
        prompt: 'Which HTTP method should create a brand-new user via `/api/users`?',
        code: `??? /api/users HTTP/1.1
Content-Type: application/json

{ "name": "Sam", "email": "sam@example.com" }`,
        options: ['GET', 'POST', 'DELETE', 'HEAD'],
        answer: 1,
        explanation: '`POST` sends a request body to create a new resource on the server. `GET` should only read data and never modify state!',
        modernTip: 'On success, return `201 Created` with a `Location` header pointing to the newly created resource.'
      },
      {
        id: 'fs0_c1',
        shortTitle: 'Status Codes',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 120,
        title: 'HTTP Status Code Families',
        filename: 'http-response.txt',
        lesson: 'Status codes group cleanly: `2xx` = success, `4xx` = client mistake (bad input, missing auth, not found), `5xx` = server crashed/errored.',
        prompt: 'A user requests `GET /api/orders/999`, and order `999` does not exist in the database. Which status code fits best?',
        code: `GET /api/orders/999  ->  HTTP/1.1 ???`,
        options: ['200 OK', '404 Not Found', '500 Internal Server Error', '301 Moved Permanently'],
        answer: 1,
        explanation: '`404 Not Found` tells the frontend cleanly that the requested resource does not exist. Reserve `500` strictly for unexpected server bugs!',
        modernTip: 'Use `400 Bad Request` for invalid form/JSON input, `401 Unauthorized` when not logged in, and `403 Forbidden` when logged in without permission.'
      },
      {
        id: 'fs0_c2',
        shortTitle: '@RestController',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 130,
        title: 'Returning JSON from Spring Boot',
        filename: 'TaskController.java',
        lesson: 'In Spring Boot, `@RestController` combines `@Controller` + `@ResponseBody`, automatically converting returned Java objects/records into JSON.',
        prompt: 'Fill in the annotation that turns this class into a JSON REST API controller.',
        code: `@___
@RequestMapping("/api/tasks")
public class TaskController {
    @GetMapping
    public List<Task> all() {
        return List.of(new Task(1, "Ship MVP"));
    }
}`,
        blankPlaceholder: 'AnnotationName',
        accepted: ['RestController'],
        hint: 'Two words in PascalCase: Rest + Controller.',
        explanation: '`@RestController` tells Spring to serialize return values straight to JSON (using Jackson) instead of looking for an HTML template file.',
        modernTip: 'Java `record`s work seamlessly with Jackson for clean request and response DTOs!'
      },
      {
        id: 'fs0_c3',
        shortTitle: '@PathVariable',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 130,
        title: 'Reading Values from the URL Path',
        filename: 'UserController.java',
        lesson: 'Use `@PathVariable` for values inside the URL path like `/users/{id}`, and `@RequestParam` for query strings like `/users?role=admin`.',
        prompt: 'Fill in the annotation that binds `{id}` from the URL into the `long id` parameter.',
        code: `@GetMapping("/api/users/{id}")
public User getUser(@___ long id) {
    return userService.findById(id);
}`,
        blankPlaceholder: 'AnnotationName',
        accepted: ['PathVariable'],
        hint: 'Path + Variable in PascalCase.',
        explanation: '`@PathVariable` extracts `{id}` directly from the URI template. For `?page=2`, you would use `@RequestParam int page`.',
        modernTip: 'Use `@RequestBody` to parse incoming JSON request bodies into a Java object or record.'
      },
      {
        id: 'fs0_c4',
        shortTitle: '@RequestBody',
        typeLabel: 'Spot the Bug',
        kind: 'bug',
        xp: 130,
        title: 'Why Is My POST Body Always Empty?',
        filename: 'OrderController.java',
        lesson: 'When a frontend sends JSON in a `POST` body, Spring does NOT bind it unless the parameter is annotated with `@RequestBody`.',
        prompt: 'Click the line that forgets `@RequestBody`, causing `req` fields to arrive as `null`.',
        code: `@PostMapping("/api/orders")
public Order create(CreateOrderReq req) {
    return orderService.place(req);
}`,
        bugLine: 1,
        explanation: 'Without `@RequestBody`, Spring tries to read `req` from query/form parameters instead of the JSON body! Add `@RequestBody @Valid CreateOrderReq req`.',
        modernTip: 'Pairing `@RequestBody` with `@Valid` validates incoming JSON fields before your service code even runs.'
      },
      {
        id: 'fs0_c5',
        shortTitle: 'JSON DTOs',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 130,
        title: 'Never Return Database Entities Directly',
        filename: 'UserResponse.java',
        lesson: 'A DTO (Data Transfer Object) is a small record/class shaped specifically for what the API should send to the browser — hiding private DB columns.',
        prompt: 'Why should `GET /api/users/{id}` return a `UserResponse` DTO instead of the raw `@Entity User`?',
        code: `public record UserResponse(Long id, String name, String role) {}`,
        options: [
          'Entities cannot be converted to JSON',
          'DTOs prevent leaking secrets like `passwordHash` and decouple the API from DB schema changes',
          'Records use less network bandwidth only when empty',
          'HTTP forbids returning classes named User'
        ],
        answer: 1,
        explanation: 'Returning raw entities risks accidentally leaking `passwordHash`, internal tokens, or triggering lazy-loading serialization crashes! Always map to a clean response DTO.',
        modernTip: 'Java `record`s are ideal DTOs — immutable, concise, and zero boilerplate.'
      }
    ],
    boss: {
      id: 'fs0_boss',
      shortName: '500 Error Hydra',
      title: 'Mini-Boss: First Full-Stack API Outage',
      stages: [
        {
          kind: 'mcq',
          filename: 'http-response.txt',
          lesson: 'Query params follow `?` in the URL (`?search=coffee&page=1`).',
          prompt: 'Stage 1/3 — Which Spring annotation reads `page=2` from `GET /api/items?page=2`?',
          code: `@GetMapping("/api/items")
public List<Item> list(@???(defaultValue = "1") int page) { ... }`,
          options: ['@PathVariable', '@RequestParam', '@RequestBody', '@RestController'],
          answer: 1,
          explanation: '`@RequestParam` reads query-string parameters after `?` and even supports `defaultValue` and `required = false`!'
        },
        {
          kind: 'fill',
          filename: 'ItemController.java',
          lesson: 'HTTP `201 Created` is the standard status when a `POST` creates a new resource.',
          prompt: 'Stage 2/3 — Which annotation maps an HTTP `DELETE /api/items/{id}` route?',
          code: `@___("/api/items/{id}")
public void remove(@PathVariable long id) {
    repo.deleteById(id);
}`,
          blankPlaceholder: 'AnnotationName',
          accepted: ['DeleteMapping'],
          hint: 'Matches @GetMapping and @PostMapping — Delete + Mapping.',
          explanation: '`@DeleteMapping` handles HTTP `DELETE` requests cleanly and explicitly.'
        },
        {
          kind: 'mcq',
          filename: 'json-contract.json',
          lesson: 'Idempotent means calling the exact same request multiple times produces the same final state.',
          prompt: 'Stage 3/3 — Which HTTP method is NOT idempotent (calling it twice can create duplicate orders)?',
          code: `// User double-clicks "Pay Now" button`,
          options: ['GET', 'PUT', 'DELETE', 'POST'],
          answer: 3,
          explanation: '`POST` typically creates a new resource every time it is called — which is why checkout buttons should disable on click and use an idempotency key on the backend!'
        }
      ]
    }
  },

  // =========================================================================
  // ISLAND II: SPRING BOOT CITADEL
  // =========================================================================
  {
    id: 1,
    name: 'Spring Boot Citadel',
    shortName: 'II. Spring Boot',
    tagline: 'DI • Services • Validation • Error Handling',
    challenges: [
      {
        id: 'fs1_c0',
        shortTitle: 'Constructor DI',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 130,
        title: 'Dependency Injection: Constructor vs Field',
        filename: 'OrderService.java',
        lesson: 'Spring creates and wires objects ("beans") for you. Pass dependencies through the constructor with `private final` fields — Spring injects them automatically!',
        prompt: 'Why do Spring devs prefer constructor injection over `@Autowired` on fields?',
        code: `@Service
public class OrderService {
    private final PaymentClient payments;
    public OrderService(PaymentClient payments) {
        this.payments = payments;
    }
}`,
        options: [
          'Field injection does not compile in Java 17+',
          'Dependencies can be `final`, cannot be null, and are trivial to unit-test with `new OrderService(mock)`',
          'Constructor injection skips creating beans',
          'Field injection disables HTTP routing'
        ],
        answer: 1,
        explanation: 'With constructor injection, your service is immutable (`final`), impossible to construct half-initialized, and easy to unit-test without spinning up Spring at all!',
        modernTip: 'When a class has only one constructor, Spring does not even require `@Autowired` on it.'
      },
      {
        id: 'fs1_c1',
        shortTitle: 'Layer Roles',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 130,
        title: 'Organizing Controller → Service → Repository',
        filename: 'InvoiceService.java',
        lesson: 'Clean full-stack apps split work into 3 layers: `@RestController` (HTTP), `@Service` (business rules), and `@Repository` (database access).',
        prompt: 'Which stereotype annotation marks a business-logic class as a Spring bean?',
        code: `@___
public class InvoiceService {
    public BigDecimal calculateTax(BigDecimal subtotal) {
        return subtotal.multiply(new BigDecimal("0.08"));
    }
}`,
        blankPlaceholder: 'AnnotationName',
        accepted: ['Service'],
        hint: '7-letter stereotype sitting between Controller and Repository.',
        explanation: '`@Service` marks the business-logic layer and registers the class for dependency injection.',
        modernTip: 'Keeping business rules inside `@Service` keeps controllers thin and makes logic reusable across REST, schedulers, and message consumers.'
      },
      {
        id: 'fs1_c2',
        shortTitle: 'Env Config',
        typeLabel: 'Spot the Bug',
        kind: 'bug',
        xp: 140,
        title: 'Never Commit Secrets in application.yml',
        filename: 'application.yml',
        lesson: 'Configuration like DB passwords and API keys should come from environment variables (`${DB_PASSWORD}`) — NEVER hardcoded into Git!',
        prompt: 'Click the line that leaks a production credential into source control.',
        code: `spring:
  datasource:
    url: \${DB_URL}
    username: app_user
    password: "SuperSecretProdPassword123!"
server:
  port: 8080`,
        bugLine: 4,
        explanation: 'Hardcoding passwords or API keys in `application.yml` exposes them forever in Git history! Use `password: ${DB_PASSWORD}` and inject secrets via your host/CI/Docker env.',
        modernTip: 'Use Spring profiles (`application-dev.yml`, `application-prod.yml`) to swap local vs prod settings cleanly.'
      },
      {
        id: 'fs1_c3',
        shortTitle: 'Validation',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 130,
        title: 'Validating User Input Automatically',
        filename: 'SignupRequest.java',
        lesson: 'Jakarta Bean Validation annotations like `@NotBlank`, `@Email`, and `@Size` reject bad payloads with `400 Bad Request` when paired with `@Valid` on the controller param.',
        prompt: 'Fill in the annotation that triggers validation on `SignupRequest` inside the controller.',
        code: `@PostMapping("/api/signup")
public void signup(@___ @RequestBody SignupRequest req) {
    authService.register(req);
}`,
        blankPlaceholder: 'AnnotationName',
        accepted: ['Valid'],
        hint: '5-letter annotation from `jakarta.validation`.',
        explanation: '`@Valid` tells Spring to run every constraint (`@Email`, `@NotBlank`, `@Positive`) on `req` before entering your method!',
        modernTip: 'Never trust frontend validation alone — anyone can send raw JSON via `curl` or Postman.'
      },
      {
        id: 'fs1_c4',
        shortTitle: 'Global Errors',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 140,
        title: 'Clean API Errors with @RestControllerAdvice',
        filename: 'GlobalErrorHandler.java',
        lesson: 'Instead of repeating `try/catch` in every controller, `@RestControllerAdvice` catches exceptions in one central place and returns clean JSON errors.',
        prompt: 'What problem does `@RestControllerAdvice` solve?',
        code: `@RestControllerAdvice
public class GlobalErrorHandler {
    @ExceptionHandler(NotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ApiError handle(NotFoundException ex) {
        return new ApiError("NOT_FOUND", ex.getMessage());
    }
}`,
        options: [
          'It speeds up SQL queries automatically',
          'It centralizes exception-to-HTTP-response mapping so controllers stay clean and errors never leak stack traces',
          'It replaces all database migrations',
          'It disables CORS checks'
        ],
        answer: 1,
        explanation: 'A global advice handler turns domain exceptions into consistent JSON error shapes (`404`, `400`, `409`) without exposing internal Java stack traces to users!',
        modernTip: 'Spring Boot 3 also supports RFC 7807 `ProblemDetail` responses out of the box.'
      },
      {
        id: 'fs1_c5',
        shortTitle: 'Actuator Health',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 130,
        title: 'Production Health Checks',
        filename: 'actuator.http',
        lesson: 'Load balancers and Kubernetes ping a health endpoint to know whether your Spring Boot app is alive and ready for traffic.',
        prompt: 'Which Spring Boot Actuator endpoint tells Kubernetes/load balancers if the service is UP?',
        code: `GET /actuator/???  ->  { "status": "UP" }`,
        options: ['health', 'passwords', 'drop-tables', 'compile'],
        answer: 0,
        explanation: '`/actuator/health` checks app status plus dependencies (DB, Redis, disk space). Keep sensitive actuator endpoints like `/env` or `/beans` locked down in production!',
        modernTip: 'Enable Kubernetes readiness/liveness probes via `management.endpoint.health.probes.enabled=true`.'
      }
    ],
    boss: {
      id: 'fs1_boss',
      shortName: 'Bean Cycle Golem',
      title: 'Mini-Boss: Spring Startup Crash',
      stages: [
        {
          kind: 'mcq',
          filename: 'startup-error.log',
          lesson: 'If `ServiceA` requires `ServiceB` AND `ServiceB` requires `ServiceA`, Spring cannot decide which to build first.',
          prompt: 'Stage 1/3 — Spring fails to start with `circular reference` between `AuthService` and `UserService`. Best fix?',
          code: `AuthService -> UserService -> AuthService`,
          options: [
            'Add more RAM with -Xmx8g',
            'Refactor shared logic into a third service (or decouple with events) to break the cycle',
            'Make every field public static',
            'Delete one of the databases'
          ],
          answer: 1,
          explanation: 'A circular dependency is a design smell! Extracting shared logic into a small third helper or publishing an `ApplicationEvent` keeps your architecture clean.'
        },
        {
          kind: 'fill',
          filename: 'EmailConfig.java',
          lesson: '`@Value` injects a single property from `application.yml` or an environment variable.',
          prompt: 'Stage 2/3 — Fill in the annotation that injects `app.mail.from` into this field.',
          code: `@___("\${app.mail.from}")
private String fromAddress;`,
          blankPlaceholder: 'AnnotationName',
          accepted: ['Value'],
          hint: '5-letter annotation reading a single config property.',
          explanation: '`@Value("${app.mail.from}")` injects config values cleanly. For groups of related settings, `@ConfigurationProperties` is even better!'
        },
        {
          kind: 'mcq',
          filename: 'controller-flow.txt',
          lesson: 'Each layer has a clear job: HTTP → Business Rules → Database.',
          prompt: 'Stage 3/3 — What is the cleanest request flow in a Spring Boot full-stack backend?',
          code: `Browser JSON request -> ???`,
          options: [
            'Browser -> SQL Database directly',
            'Controller -> Service -> Repository -> Database',
            'Repository -> Controller -> Service',
            'Entity -> Controller -> Browser'
          ],
          answer: 1,
          explanation: 'Controllers handle HTTP/validation, Services own business rules/transactions, and Repositories talk to the database.'
        }
      ]
    }
  },

  // =========================================================================
  // ISLAND III: SQL & JPA VAULT
  // =========================================================================
  {
    id: 2,
    name: 'SQL & JPA Vault',
    shortName: 'III. SQL & JPA',
    tagline: 'Joins • SQLi Safety • Entities • N+1 Trap',
    challenges: [
      {
        id: 'fs2_c0',
        shortTitle: 'SQL Injection',
        typeLabel: 'Spot the Bug',
        kind: 'bug',
        xp: 140,
        title: 'Stop SQL Injection Cold',
        filename: 'LoginRepo.java',
        lesson: 'NEVER glue user input into a SQL string with `+`! Attackers can pass `\' OR 1=1 --` to bypass logins or dump tables. Always use parameterized queries (`?` / `:param`).',
        prompt: 'Click the line that opens the database to SQL injection.',
        code: `public boolean login(String email, String pw) {
    String sql = "SELECT id FROM users WHERE email = '" + email + "'";
    return jdbc.queryForList(sql).size() == 1;
}`,
        bugLine: 1,
        explanation: 'Concatenating `email` directly lets malicious input rewrite the SQL query itself! Use `jdbc.queryForList("SELECT id FROM users WHERE email = ?", email)` so the DB treats input strictly as data.',
        modernTip: 'Spring Data JPA derived methods and `:named` parameters parameterize queries safely by default.'
      },
      {
        id: 'fs2_c1',
        shortTitle: 'SQL JOINs',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 140,
        title: 'INNER JOIN vs LEFT JOIN',
        filename: 'orders.sql',
        lesson: '`INNER JOIN` returns only rows that match in BOTH tables. `LEFT JOIN` keeps EVERY row from the left table, filling missing matches with `NULL`.',
        prompt: 'You want a list of ALL users, including brand-new users who have zero orders yet. Which JOIN do you use?',
        code: `SELECT u.name, o.total
FROM users u
??? orders o ON o.user_id = u.id;`,
        options: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'DROP JOIN'],
        answer: 1,
        explanation: '`LEFT JOIN` keeps every row from `users`, returning `NULL` for `o.total` when a user has no orders yet. `INNER JOIN` would hide them!',
        modernTip: 'Always index foreign key columns (`orders.user_id`) so joins stay fast as tables grow.'
      },
      {
        id: 'fs2_c2',
        shortTitle: 'JPA Entity',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 140,
        title: 'Mapping a Java Class to a DB Table',
        filename: 'Product.java',
        lesson: 'In Spring Data JPA, `@Entity` marks a class as a database table row, and `@Id` marks its primary key column.',
        prompt: 'Fill in the annotation that marks `id` as the primary key.',
        code: `@Entity
public class Product {
    @___
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
}`,
        blankPlaceholder: 'AnnotationName',
        accepted: ['Id'],
        hint: '2-letter annotation representing the unique primary key.',
        explanation: '`@Id` designates the primary key column in JPA. Pairing it with `@GeneratedValue` lets Postgres/MySQL auto-increment IDs for you.',
        modernTip: 'For production schema changes, use Flyway or Liquibase migrations instead of `ddl-auto=update`!'
      },
      {
        id: 'fs2_c3',
        shortTitle: 'JpaRepository',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 140,
        title: 'Free CRUD with Spring Data JPA',
        filename: 'UserRepo.java',
        lesson: 'Extending `JpaRepository<User, Long>` automatically gives you `save()`, `findById()`, `findAll()`, `deleteById()`, and derived queries just by naming methods!',
        prompt: 'What SQL does Spring Data generate for `Optional<User> findByEmail(String email);`?',
        code: `public interface UserRepo extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
}`,
        options: [
          'It throws an error because there is no method body',
          'SELECT * FROM user WHERE email = ? (parameterized)',
          'DELETE FROM user WHERE email = ?',
          'It loads the entire table into Java memory and filters'
        ],
        answer: 1,
        explanation: 'Spring Data parses the method name at startup and generates a safe, parameterized `SELECT ... WHERE email = ?` query automatically!',
        modernTip: 'You can even chain conditions like `findByStatusAndCreatedAtAfter(...)` or use `@Query` for complex SQL.'
      },
      {
        id: 'fs2_c4',
        shortTitle: 'N+1 Problem',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 150,
        title: 'The Sneaky N+1 Query Slowdown',
        filename: 'OrderService.java',
        lesson: 'Fetching 50 orders in 1 query, then looping over them and triggering 1 extra DB query per order to load items = **51 queries** ("N+1 problem")!',
        prompt: 'How do you fix an N+1 query when loading orders along with their items?',
        code: `List<Order> orders = orderRepo.findAll(); // 1 query
for (Order o : orders) {
    o.getItems().size(); // +1 query PER order!
}`,
        options: [
          'Increase Tomcat thread count',
          'Use a `JOIN FETCH` query or `@EntityGraph` to load orders and items in 1 query',
          'Call `orderRepo.findAll()` twice',
          'Remove the primary key'
        ],
        answer: 1,
        explanation: '`JOIN FETCH` (or `@EntityGraph`) tells JPA to grab both tables in a single SQL round-trip instead of hammering the database N extra times!',
        modernTip: 'Turn on SQL logging in dev (`spring.jpa.show-sql=true`) so you spot N+1 loops instantly.'
      },
      {
        id: 'fs2_c5',
        shortTitle: '@Transactional',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 140,
        title: 'All-or-Nothing Database Updates',
        filename: 'TransferService.java',
        lesson: 'When two DB writes must BOTH succeed or BOTH roll back (like debiting Account A and crediting Account B), wrap the method in `@Transactional`.',
        prompt: 'Fill in the Spring annotation that ensures atomic commit/rollback.',
        code: `@___
public void transfer(long fromId, long toId, BigDecimal amt) {
    debit(fromId, amt);
    credit(toId, amt); // if this throws, debit rolls back!
}`,
        blankPlaceholder: 'AnnotationName',
        accepted: ['Transactional'],
        hint: 'Starts with Transaction + al.',
        explanation: '`@Transactional` runs both writes inside one DB transaction. If an unchecked exception is thrown, the debit rolls back cleanly so money never vanishes!',
        modernTip: 'For read-only queries, `@Transactional(readOnly = true)` skips dirty checking for a nice perf boost.'
      }
    ],
    boss: {
      id: 'fs2_boss',
      shortName: 'SQLi Kraken',
      title: 'Mini-Boss: Database Meltdown',
      stages: [
        {
          kind: 'mcq',
          filename: 'schema.sql',
          lesson: 'Database migrations keep dev, staging, and prod schemas identical and version-controlled.',
          prompt: 'Stage 1/3 — Which tool manages versioned SQL migrations (`V1__init.sql`, `V2__add_roles.sql`) in Spring Boot?',
          code: `src/main/resources/db/migration/V1__init.sql`,
          options: ['Flyway (or Liquibase)', 'CSS Grid', 'Lombok', 'Javadoc'],
          answer: 0,
          explanation: 'Flyway applies versioned SQL files automatically on startup and records which ones ran in `flyway_schema_history`.'
        },
        {
          kind: 'fill',
          filename: 'pagination.java',
          lesson: 'Never return 1 million database rows in one API call — paginate with `Pageable`!',
          prompt: 'Stage 2/3 — What SQL keyword limits how many rows a query returns (e.g., 20 per page)?',
          code: `SELECT * FROM posts ORDER BY created_at DESC ___ 20 OFFSET 0;`,
          blankPlaceholder: 'SQL keyword',
          accepted: ['LIMIT'],
          hint: '5-letter SQL keyword capping row count.',
          explanation: '`LIMIT 20 OFFSET 0` fetches only one page of data, keeping both database and browser snappy.'
        },
        {
          kind: 'mcq',
          filename: 'index.sql',
          lesson: 'An index is like a book\'s index — it lets the DB jump straight to matching rows instead of scanning the entire table.',
          prompt: 'Stage 3/3 — Searching `WHERE email = ?` on a 5M-row table suddenly takes 4 seconds. First fix?',
          code: `CREATE ??? idx_users_email ON users(email);`,
          options: ['INDEX', 'VIEW', 'COMMENT', 'BACKUP'],
          answer: 0,
          explanation: 'Adding a B-tree `INDEX` on frequently queried columns turns a full table scan (O(n)) into a sub-millisecond lookup (O(log n))!'
        }
      ]
    }
  },

  // =========================================================================
  // ISLAND IV: FRONTEND & API BRIDGE
  // =========================================================================
  {
    id: 3,
    name: 'Frontend & API Bridge',
    shortName: 'IV. Frontend API',
    tagline: 'fetch() • JSON • CORS • React State',
    challenges: [
      {
        id: 'fs3_c0',
        shortTitle: 'fetch() POST',
        typeLabel: 'Spot the Bug',
        kind: 'bug',
        xp: 140,
        title: 'Forgetting Content-Type on JSON POST',
        filename: 'api.js',
        lesson: 'When calling a Spring Boot API with `fetch()`, include `headers: { "Content-Type": "application/json" }` and `JSON.stringify(data)` so the backend knows it\'s JSON!',
        prompt: 'Click the line where the raw JS object is sent instead of a JSON string.',
        code: `async function createTask(title) {
    return fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: { title }
    });
}`,
        bugLine: 4,
        explanation: '`fetch()` expects `body` to be a string (or FormData/Blob), NOT a plain object! Pass `body: JSON.stringify({ title })` — otherwise JS sends `"[object Object]"`.',
        modernTip: 'Also check `if (!res.ok) throw new Error(...)` because `fetch()` does NOT reject on `404` or `500`!'
      },
      {
        id: 'fs3_c1',
        shortTitle: 'fetch() Errors',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 140,
        title: 'The Sneaky fetch() 404 Gotcha',
        filename: 'api.js',
        lesson: '`fetch()` ONLY throws into `catch` on network failure (offline/DNS error) — an HTTP `404` or `500` still resolves normally!',
        prompt: 'The server returns `500 Internal Server Error`. What happens in this code?',
        code: `try {
    const res = await fetch("/api/profile");
    const data = await res.json();
    showProfile(data);
} catch (err) {
    showErrorBanner();
}`,
        options: [
          'It jumps straight into `catch` automatically',
          'It does NOT throw on 500 — you must check `if (!res.ok) throw ...`',
          'The browser retries 10 times automatically',
          'It converts 500 into 200 OK'
        ],
        answer: 1,
        explanation: 'Always check `if (!res.ok)` after `await fetch(...)` before calling `res.json()` so `4xx`/`5xx` API errors trigger your error banner cleanly!',
        modernTip: 'Libraries like `axios` or TanStack Query handle HTTP error throwing and caching for you.'
      },
      {
        id: 'fs3_c2',
        shortTitle: 'CORS Basics',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 140,
        title: 'Why Is the Browser Blocking My API?',
        filename: 'CorsConfig.java',
        lesson: 'Browsers block JS on `localhost:5173` (React) from reading responses from `localhost:8080` (Spring Boot) unless the server explicitly sends CORS headers allowing that origin.',
        prompt: 'Your React app (`:5173`) gets a CORS error calling Spring Boot (`:8080`), even though `curl` works! Where do you fix it?',
        code: `Access to fetch at 'http://localhost:8080/api/tasks'
from origin 'http://localhost:5173' blocked by CORS policy`,
        options: [
          'Inside the browser settings',
          'On the backend — allow origin `http://localhost:5173` in Spring CORS config (or proxy via Vite)',
          'Inside SQL schema',
          'By disabling JSON'
        ],
        answer: 1,
        explanation: 'CORS is enforced by the browser as a security guard. Configure allowed origins on your Spring Boot backend (never use `*` with credentials in prod!), or configure a dev proxy in `vite.config.js`.',
        modernTip: 'Remember: `curl` and Postman ignore CORS because they aren\'t browsers!'
      },
      {
        id: 'fs3_c3',
        shortTitle: 'React Lists',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 140,
        title: 'Rendering API Lists in React',
        filename: 'TaskList.jsx',
        lesson: 'When rendering arrays with `.map()` in React, give each element a unique stable prop (`key={task.id}`) so React tracks updates efficiently.',
        prompt: 'Fill in the React prop name that uniquely identifies each rendered `<li>`.',
        code: `<ul>
  {tasks.map(task => (
    <li ___={task.id}>{task.title}</li>
  ))}
</ul>`,
        blankPlaceholder: 'propName',
        accepted: ['key'],
        hint: '3-letter prop name React warns about in the console if missing.',
        explanation: '`key={task.id}` lets React match each item cleanly when tasks are added, sorted, or deleted — prefer database IDs over array indexes!',
        modernTip: 'Using array index as `key` can cause weird input bugs when deleting or reordering rows.'
      },
      {
        id: 'fs3_c4',
        shortTitle: 'async / await',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 130,
        title: 'Waiting for Promises Cleanly',
        filename: 'profile.js',
        lesson: 'Calling `fetch()` returns a `Promise` (a value arriving later). Inside an `async` function, put `await` in front of it to pause until the response arrives.',
        prompt: 'Fill in the keyword that waits for `res.json()` to finish parsing.',
        code: `async function loadUser(id) {
    const res = await fetch(\`/api/users/\${id}\`);
    const user = ___ res.json();
    return user;
}`,
        blankPlaceholder: 'keyword',
        accepted: ['await'],
        hint: '5-letter keyword paired with `async`.',
        explanation: '`res.json()` ALSO returns a Promise! Without `await`, `user` is a `Promise { <pending> }` object instead of your JSON data.',
        modernTip: 'Run independent requests in parallel using `await Promise.all([fetchA(), fetchB()])`!'
      },
      {
        id: 'fs3_c5',
        shortTitle: 'UI States',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 130,
        title: 'The 3 Essential Full-Stack UI States',
        filename: 'Dashboard.jsx',
        lesson: 'Every screen that loads data from an API should explicitly handle: **loading**, **error**, and **empty/success** states.',
        prompt: 'Why should buttons like "Submit Order" disable while `isSubmitting` is `true`?',
        code: `<button disabled={isSubmitting}>Place Order</button>`,
        options: [
          'Only to change the button color',
          'To prevent accidental double-POST duplicate submissions while the network request is in flight',
          'Because HTML requires disabled buttons for JSON',
          'To clear localStorage'
        ],
        answer: 1,
        explanation: 'Users click twice on slow networks! Disabling while in-flight (plus backend idempotency) stops duplicate payments and double-created records.',
        modernTip: 'Always reset `isSubmitting` inside a `finally` block so the button recovers after errors!'
      }
    ],
    boss: {
      id: 'fs3_boss',
      shortName: 'CORS Phantom',
      title: 'Mini-Boss: Frontend-to-Backend Disconnect',
      stages: [
        {
          kind: 'mcq',
          filename: 'api.js',
          lesson: 'Always encode user text placed into URL query parameters so spaces and `&` don\'t break the route.',
          prompt: 'Stage 1/3 — A user searches for `C++ & Java` and the backend only receives `C++ `. What JS helper fixes it?',
          code: `fetch("/api/search?q=" + ???(query))`,
          options: ['encodeURIComponent', 'Math.floor', 'JSON.parse', 'parseInt'],
          answer: 0,
          explanation: '`encodeURIComponent("C++ & Java")` safely turns `&`, `+`, and spaces into URL-safe escape codes!'
        },
        {
          kind: 'fill',
          filename: 'headers.http',
          lesson: 'Sending a JWT token in REST calls uses the standard `Authorization` header with the `Bearer` prefix.',
          prompt: 'Stage 2/3 — Complete the prefix before the JWT token inside the `Authorization` header.',
          code: `Authorization: ___ eyJhbGciOiJIUzI1NiJ9...`,
          blankPlaceholder: 'word',
          accepted: ['Bearer'],
          hint: '6-letter word meaning "whoever holds this token".',
          explanation: '`Authorization: Bearer <token>` is the standard RFC 6750 header for sending access tokens to Spring Security.'
        },
        {
          kind: 'mcq',
          filename: 'vite-proxy.js',
          lesson: 'A dev proxy lets the frontend call `/api/...` on the same origin during local development, sidestepping CORS seamlessly.',
          prompt: 'Stage 3/3 — In a React + Spring Boot app, which URL lets you avoid hardcoding `http://localhost:8080` in every fetch?',
          code: `// Better for dev, staging, AND prod`,
          options: [
            'Relative path `/api/tasks` (routed by proxy in dev & reverse proxy in prod)',
            'Hardcoded `http://127.0.0.1:8080/api/tasks`',
            'file:///home/user/tasks.json',
            'ftp://localhost/tasks'
          ],
          answer: 0,
          explanation: 'Using relative `/api/...` paths (or an `import.meta.env.VITE_API_URL` env var) makes the exact same frontend build work across local, staging, and production!'
        }
      ]
    }
  },

  // =========================================================================
  // ISLAND V: AUTH, TESTING & DEPLOY CORE
  // =========================================================================
  {
    id: 4,
    name: 'Auth, Testing & Deploy Core',
    shortName: 'V. Auth & Deploy',
    tagline: 'BCrypt • 401/403 • JUnit • Docker',
    challenges: [
      {
        id: 'fs4_c0',
        shortTitle: 'Password Hash',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 150,
        title: 'Storing Passwords Safely',
        filename: 'AuthService.java',
        lesson: 'NEVER store plain-text or reversible/fast-hashed (MD5/SHA1) passwords! Use a slow adaptive salted hash like **BCrypt** (or Argon2) built into Spring Security.',
        prompt: 'Which encoder should Spring Security use to hash user passwords before saving to Postgres?',
        code: `@Bean
PasswordEncoder passwordEncoder() {
    return new ???();
}`,
        options: ['BCryptPasswordEncoder', 'PlainTextEncoder', 'Base64Encoder', 'StringBuilder'],
        answer: 0,
        explanation: '`BCryptPasswordEncoder` automatically generates a random salt per password and is intentionally slow to resist brute-force cracking if the DB leaks!',
        modernTip: 'Base64 is encoding, NOT encryption or hashing — anyone can decode it in 1 second!'
      },
      {
        id: 'fs4_c1',
        shortTitle: '401 vs 403',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 150,
        title: 'Authentication (401) vs Authorization (403)',
        filename: 'SecurityConfig.java',
        lesson: '**401 Unauthorized** = "Who are you? Please log in." **403 Forbidden** = "I know who you are, but you don\'t have permission for this!"',
        prompt: 'A logged-in regular user tries to call `DELETE /api/admin/users/5`. Which HTTP status should the server return?',
        code: `// Valid login token, but role = USER (needs ADMIN)`,
        options: ['200 OK', '401 Unauthorized', '403 Forbidden', '404 Not Found'],
        answer: 2,
        explanation: 'The user IS authenticated, they just lack the `ADMIN` role — so return `403 Forbidden`. Return `401` when the token/session is missing or expired!',
        modernTip: 'Enforce role checks on the backend (`@PreAuthorize("hasRole(\'ADMIN\')")`) — hiding a button in React is NOT security!'
      },
      {
        id: 'fs4_c2',
        shortTitle: 'JUnit 5',
        typeLabel: 'Fill the Blank',
        kind: 'fill',
        xp: 150,
        title: 'Writing Automated Tests with JUnit 5',
        filename: 'PriceServiceTest.java',
        lesson: 'Automated tests let you refactor with zero fear! In JUnit 5, mark each test method with `@Test` and verify results with `assertEquals(expected, actual)`.',
        prompt: 'Fill in the JUnit 5 annotation that marks this method as an executable test.',
        code: `class PriceServiceTest {
    @___
    void appliesTenPercentDiscount() {
        var result = service.discount(100, 10);
        assertEquals(90, result);
    }
}`,
        blankPlaceholder: 'AnnotationName',
        accepted: ['Test'],
        hint: '4-letter annotation from `org.junit.jupiter.api`.',
        explanation: '`@Test` tells Maven/Gradle and your IDE to run this method as part of the test suite — catching regressions before code ever hits production!',
        modernTip: 'Use Mockito (`mock(UserRepo.class)`) to unit-test services fast without needing a real database.'
      },
      {
        id: 'fs4_c3',
        shortTitle: 'Dockerfile',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 150,
        title: 'Shipping Spring Boot in a Container',
        filename: 'Dockerfile',
        lesson: 'A Docker image packages your exact Java runtime + compiled Spring Boot `.jar` so it runs identically on your laptop, CI, and the cloud.',
        prompt: 'What does this minimal `Dockerfile` do when the container starts?',
        code: `FROM eclipse-temurin:21-jre
COPY target/app.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]`,
        options: [
          'Installs Postgres inside Java',
          'Runs your compiled `app.jar` on Java 21 JRE listening on port 8080',
          'Deletes target/app.jar',
          'Compiles React CSS'
        ],
        answer: 1,
        explanation: 'Using a slim `-jre` runtime image (instead of full JDK) makes production images smaller, faster to deploy, and reduces attack surface!',
        modernTip: 'Use a multi-stage Dockerfile: build with Maven/JDK in stage 1, copy only the `.jar` into stage 2 JRE!'
      },
      {
        id: 'fs4_c4',
        shortTitle: 'JWT Safety',
        typeLabel: 'Spot the Bug',
        kind: 'bug',
        xp: 150,
        title: 'Don\'t Put Secrets Inside a JWT Payload',
        filename: 'JwtService.java',
        lesson: 'A JWT payload is only Base64-encoded — ANY user can read it in DevTools! It is *signed* (tamper-proof), NOT *encrypted* (secret).',
        prompt: 'Click the line that dangerously stores a sensitive credential inside a JWT claim.',
        code: `String token = Jwts.builder()
    .subject(user.id().toString())
    .claim("role", user.role())
    .claim("passwordHash", user.passwordHash())
    .expiration(expiry)
    .signWith(key)
    .compact();`,
        bugLine: 3,
        explanation: 'Never put passwords, hashes, SSNs, or API keys inside JWT claims — anyone holding the token can decode the payload instantly! Keep JWTs tiny (`sub`, `role`, `exp`).',
        modernTip: 'Prefer storing session/auth tokens in `HttpOnly; Secure; SameSite=Lax` cookies to protect against XSS token theft.'
      },
      {
        id: 'fs4_c5',
        shortTitle: 'CI/CD Basics',
        typeLabel: 'MCQ',
        kind: 'mcq',
        xp: 150,
        title: 'What Every Pull Request Pipeline Runs',
        filename: 'ci.yml',
        lesson: 'Continuous Integration (CI) automatically builds and tests every push/PR so broken code never sneaks into `main`.',
        prompt: 'What is the ideal order of steps in a full-stack CI pipeline before deploying?',
        code: `on: [push, pull_request]`,
        options: [
          'Deploy to prod -> pray -> run tests next week',
          'Install deps -> Lint/Compile -> Run unit & integration tests -> Build Docker image -> Deploy',
          'Delete database -> Deploy -> Run tests',
          'Only check README spelling'
        ],
        answer: 1,
        explanation: 'Automated tests and build checks act as a safety net — only green builds produce an immutable Docker image ready to ship!',
        modernTip: 'Add Testcontainers to spin up a real ephemeral Postgres container during integration tests.'
      }
    ],
    boss: {
      id: 'fs4_boss',
      shortName: 'Prod Breach Dragon',
      title: 'Final Boss: Full-Stack Launch Readiness',
      stages: [
        {
          kind: 'mcq',
          filename: 'security.txt',
          lesson: 'XSS (Cross-Site Scripting) happens when untrusted user text is injected as raw HTML/JS into another user\'s page.',
          prompt: 'Stage 1/3 — React escapes text inside `{comment}` safely by default. Which prop bypasses that protection and risks XSS?',
          code: `<div>{comment}</div> // safe`,
          options: ['className', 'dangerouslySetInnerHTML', 'aria-label', 'disabled'],
          answer: 1,
          explanation: '`dangerouslySetInnerHTML` injects raw HTML directly into the DOM — sanitize with DOMPurify if you ever truly must render HTML!'
        },
        {
          kind: 'fill',
          filename: 'docker-run.sh',
          lesson: 'Always supply environment-specific URLs and secrets at runtime, not baked into the image.',
          prompt: 'Stage 2/3 — Which short `docker run` flag passes an environment variable like `DB_URL=...` into a container?',
          code: `docker run -p 8080:8080 ___ DB_URL=jdbc:postgresql://... my-app`,
          blankPlaceholder: 'flag',
          accepted: ['-e', '--env'],
          hint: 'Dash followed by the first letter of "env".',
          explanation: '`-e KEY=VALUE` (or `--env-file`) lets the exact same Docker image run across dev, staging, and production.'
        },
        {
          kind: 'mcq',
          filename: 'prod-check.txt',
          lesson: 'Logs + metrics + health checks ("observability") let you diagnose prod issues in minutes instead of guessing.',
          prompt: 'Stage 3/3 — You deploy to prod and users report intermittent 500s. What makes debugging fastest?',
          code: `// Request hits React -> Spring Boot -> Postgres`,
          options: [
            'Structured JSON logs with a shared request/correlation ID (and never logging passwords!)',
            'Replacing all catch blocks with empty `{}`',
            'Turning off logging in production',
            'Hardcoding System.exit(1) on every warning'
          ],
          answer: 0,
          explanation: 'A request/correlation ID ties together logs across frontend, backend, and DB so you can trace any failed request end-to-end in seconds!'
        }
      ]
    }
  }
];

export const FULLSTACK_CHEAT_SHEET = [
  {
    tab: 'REST & HTTP',
    items: [
      { title: 'HTTP Verbs', code: 'GET read | POST create | PUT/PATCH update | DELETE remove', note: 'POST creates; GET should never mutate state.' },
      { title: 'Status Codes', code: '200 OK | 201 Created | 400 Bad Input\n401 Log In | 403 Forbidden | 404 Not Found | 500 Bug', note: '4xx = client issue; 5xx = server failure.' },
      { title: 'Spring REST Params', code: '@PathVariable -> /users/{id}\n@RequestParam -> ?page=1\n@RequestBody @Valid -> JSON body', note: 'Return clean record DTOs, never raw DB entities.' },
      { title: 'JSON fetch() Pattern', code: 'const res = await fetch("/api/tasks", {\n  method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify({ title })\n});\nif (!res.ok) throw new Error(res.status);', note: 'fetch() does NOT reject on 404/500!' }
    ]
  },
  {
    tab: 'Spring Boot',
    items: [
      { title: '3-Layer Flow', code: '@RestController -> @Service -> @Repository', note: 'HTTP -> business rules -> database access.' },
      { title: 'Constructor DI', code: 'private final UserRepo repo;\npublic UserService(UserRepo repo) { this.repo = repo; }', note: 'Immutable, null-safe, easy to unit test.' },
      { title: 'Global Error Handler', code: '@RestControllerAdvice\n@ExceptionHandler(NotFoundException.class)', note: 'One central place for clean JSON errors.' },
      { title: 'Config & Secrets', code: 'password: ${DB_PASSWORD}', note: 'Use env vars, never commit secrets to Git!' }
    ]
  },
  {
    tab: 'SQL & JPA',
    items: [
      { title: 'Prevent SQL Injection', code: 'WHERE email = ?   // parameterized!\nNEVER: "WHERE email = \'" + input + "\'"', note: 'Always bind user input as query parameters.' },
      { title: 'JOINs', code: 'INNER JOIN -> matching rows in both\nLEFT JOIN  -> all left rows (NULL if missing)', note: 'Index foreign keys used in JOINs.' },
      { title: 'Avoid N+1 Queries', code: 'Use JOIN FETCH or @EntityGraph', note: 'Prevents 1 query turning into 100+ queries.' },
      { title: 'Transactions', code: '@Transactional // rollback on error', note: 'Wrap multi-step DB writes atomically.' }
    ]
  },
  {
    tab: 'Auth & Deploy',
    items: [
      { title: 'Password Hashing', code: 'new BCryptPasswordEncoder()', note: 'Never store plain text, Base64, or MD5!' },
      { title: '401 vs 403', code: '401 = not authenticated | 403 = missing role', note: 'Always enforce roles on the backend.' },
      { title: 'JWT Rules', code: 'Authorization: Bearer <token>', note: 'Payload is readable Base64 — never put secrets in it.' },
      { title: 'Docker Ship', code: 'FROM eclipse-temurin:21-jre\nCOPY target/app.jar app.jar\nENTRYPOINT ["java", "-jar", "app.jar"]', note: 'Pass secrets via docker run -e / cloud env.' }
    ]
  }
];
