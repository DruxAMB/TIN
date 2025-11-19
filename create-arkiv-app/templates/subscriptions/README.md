# 🔄 Arkiv CRUD Example

Learn the fundamentals of **Create** and **Read** operations with Arkiv blockchain.

## 🎯 What You'll Learn

- **Create entities** on Arkiv blockchain
- **Read entities** using entity keys
- **Basic error handling** for blockchain operations
- **Entity expiration** with TTL

## 🚀 Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and start creating entities!

## 💡 How It Works

### 1. **CREATE Operation**
```typescript
const { entityKey, txHash } = await walletClient.createEntity({
  payload: stringToPayload(message),
  contentType: 'text/plain',
  attributes: [
    { key: 'type', value: 'message' },
    { key: 'created', value: Date.now().toString() }
  ],
  expiresIn: 3600, // 1 hour TTL
});
```

### 2. **READ Operation**
```typescript
const entity = await publicClient.getEntity(entityKey);
const text = entity?.toText();
```

## 🔧 Environment Setup

Add your Arkiv private key to `.env.local`:

```bash
NEXT_PUBLIC_PRIVATE_KEY=0x...
```

## 🌟 Next Steps

- Try the **TTL template** to learn about entity expiration
- Explore **Queries template** for advanced data retrieval
- Check out **Subscriptions template** for real-time updates

---

**Built with ❤️ using Arkiv blockchain**
