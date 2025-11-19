# ⏰ Arkiv TTL Example

Learn **Time-To-Live (TTL)** and **entity expiration** with Arkiv blockchain.

## 🎯 What You'll Learn

- **Entity TTL** - Automatic expiration system
- **Extend entities** - Add more time before expiry
- **Real-time countdown** - Watch entities expire live
- **No manual cleanup** - Arkiv handles expiration automatically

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
