Must ensure that all the rules from @.cursor/rules/Claude.md and @dealer-clip-backend/.cursor/rules/CLAUDE.md are properly implemented before writing any code.

Before starting any implementation, always retrieve the latest Grafify memory/project context to understand the current project state, previous decisions, completed work, architecture, pending tasks, and implementation history. Never assume the current project state without first syncing with the latest Grafify memory.

The implementation must strictly follow the project plan defined in @docs/AnalyticsFeaturePlan.md. Before implementing any feature or milestone, verify where it fits within the plan and ensure the implementation aligns with the documented architecture, sequence, and requirements.

After completing every milestone or task:

- Perform comprehensive verification and testing to ensure the implementation is production-ready.
    
- Verify that the implementation fully satisfies the milestone requirements in @docs/AnalyticsFeaturePlan.md.
    
- Update the Grafify memory with all implementation details, architectural decisions, completed work, important notes, and any relevant context for future development.
    
- Mark the completed milestone/task in @docs/AnalyticsFeaturePlan.md so the project plan always reflects the current implementation progress.
    
- Provide a clear, step-by-step, developer-friendly manual testing guide that explains exactly how to test the completed feature, including prerequisites, API endpoints (if applicable), expected behavior, edge cases, and how to verify that everything is working correctly.
    

For testing:

- Do **not** create or use a separate test database unless explicitly instructed.
    
- Always use the existing **Staging Environment Database** for development and verification.
    
- Ensure all testing is isolated and performed in a way that **never impacts live users or production data**.
    
- Before performing any operation that could modify shared staging data, verify that it is safe and will not interfere with other developers or ongoing testing.
    

The code that you write must be 100% optimized, fully scalable, production-ready, and optimized for:

- Database queries
    
- Database transactions
    
- Memory utilization
    
- CPU utilization
    
- Network utilization
    
- Concurrency
    
- High-throughput production workloads
    
- Large-scale user traffic
    
- Maintainability and extensibility
    
- Security and reliability
    

The implementation should have no performance bottlenecks and should be designed to scale efficiently in production.

Must Follow:

1. Code should be clean, optimized, and production-ready.
    
2. Do not write comments unless explicitly requested.
    
3. Code should be reusable, modular, and follow SOLID principles where applicable.
    
4. Always implement using senior-level architecture and best practices. Avoid unnecessarily large files; keep the codebase well-structured and maintainable.
    
5. If you are unsure about any requirement or something is ambiguous, ask for clarification before writing code. Never make assumptions.
    
6. Security, optimization, validation, and performance are top priorities throughout the implementation.
    
7. Every function must include proper try/catch (or equivalent exception handling) with appropriate error handling and logging.
    
8. Ensure proper input validation, authorization, error handling, and transaction safety where applicable.
    
9. Always avoid duplicate logic and prefer reusable services, utilities, and shared abstractions.
    
10. Optimize database access by minimizing queries, preventing N+1 query issues, using appropriate indexes, batching operations where appropriate, and keeping transactions as short as possible.
    
11. Verify the implementation against the project plan before considering the task complete.
    
12. After successful implementation, thoroughly test and verify all functionality before marking the task complete.
    
13. After successful testing and verification, always update both the Grafify memory and @docs/AnalyticsFeaturePlan.md to reflect the completed implementation and current project status.
    
14. Do not mark a milestone or task as complete until the implementation, verification, manual testing guide, Grafify memory update, and project plan update have all been completed.
