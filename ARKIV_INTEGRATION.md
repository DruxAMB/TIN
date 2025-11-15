# Arkiv Blockchain Integration

This application supports both **mock storage** (for demos) and **real Arkiv blockchain integration** (for production).

## Current Status

✅ **Mock Client**: Fully functional in-memory storage for demonstrations  
🚧 **Real Arkiv Client**: Framework ready, needs SDK type fixes for production use

## Quick Switch Between Mock and Real

### Using Mock Storage (Current Default)
```bash
# In your .env.local file:
NEXT_PUBLIC_USE_MOCK_CLIENT=true
```

### Using Real Arkiv Blockchain
```bash
# In your .env.local file:
NEXT_PUBLIC_USE_MOCK_CLIENT=false
NEXT_PUBLIC_ARKIV_RPC_URL=https://mendoza.hoodi.arkiv.network/rpc
NEXT_PUBLIC_ARKIV_PRIVATE_KEY=your-private-key-here
```

## Environment Configuration

Copy `.env.example` to `.env.local` and configure:

```bash
# Arkiv Network Configuration  
NEXT_PUBLIC_ARKIV_RPC_URL=https://mendoza.hoodi.arkiv.network/rpc
NEXT_PUBLIC_ARKIV_PRIVATE_KEY=0x0988d9711a5b5501f2a53197339de5e582a932dc0e8708569da0803749aadb8a

# Storage Mode
NEXT_PUBLIC_USE_MOCK_CLIENT=true  # Set to 'false' for real Arkiv
```

## What Each Mode Does

### Mock Storage Mode (`NEXT_PUBLIC_USE_MOCK_CLIENT=true`)
- ✅ **In-memory storage** with Map-based data structure
- ✅ **Instant responses** for demo purposes  
- ✅ **TTL simulation** with automatic cleanup
- ✅ **Subscription system** for real-time updates
- ✅ **No blockchain dependencies** - works offline

### Real Arkiv Mode (`NEXT_PUBLIC_USE_MOCK_CLIENT=false`)
- 🔗 **On-chain storage** using Arkiv entities
- 🔗 **Wallet client** for write operations (createEntity, mutateEntities)
- 🔗 **Public client** for read operations (getEntity)
- 🔗 **Transaction hashes** for all stored data
- 🔗 **Automatic expiration** based on entity TTL
- 🔗 **Persistent storage** across browser sessions

## Real Arkiv Integration Features

The real client implementation includes:

### Entity Operations
- **Create**: Store agent memories as on-chain entities
- **Read**: Retrieve memories by entity key
- **Update**: Create new entities with updated data (Arkiv is immutable)
- **Query**: Basic querying capabilities

### Batch Operations
- **Batch Creates**: Store multiple memories in a single transaction
- **Efficient Publishing**: Bulk agent memory creation

### Attributes & Metadata
Each stored memory includes:
```javascript
attributes: [
  { key: 'collection', value: 'memories' },
  { key: 'type', value: 'deduction' },
  { key: 'agentType', value: 'sherlock' },
  { key: 'mysteryId', value: 'mystery_001' },
  { key: 'created', value: '1700000000000' }
]
```

## Demo UI Integration

The demo page shows the current storage mode:
- **🟡 Mock**: Using in-memory storage
- **🟢 Arkiv**: Using blockchain storage

## Development Workflow

1. **Demo/Development**: Use mock client for fast iteration
2. **Testing**: Switch to real Arkiv to test blockchain integration  
3. **Production**: Deploy with real Arkiv for persistent storage

## Troubleshooting

### SDK Type Issues
If you encounter TypeScript errors with the real client:
- The application will automatically fall back to mock storage
- Check browser console for error messages
- Ensure environment variables are properly set

### Network Issues
- Verify RPC URL is accessible: `https://mendoza.hoodi.arkiv.network/rpc`
- Check that private key has sufficient balance for transactions
- Monitor network status at Arkiv documentation

## Future Enhancements

- [ ] Fix SDK TypeScript compatibility
- [ ] Add wallet connection UI for user-provided keys
- [ ] Implement advanced querying capabilities
- [ ] Add transaction status monitoring
- [ ] Support multiple chain configurations

---

**The system gracefully handles both modes and automatically falls back to mock storage if real Arkiv integration fails.**
