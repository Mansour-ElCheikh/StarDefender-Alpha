// A generic type constraint for objects that can be pooled.
// They must have an `isActive` flag.
type Poolable = {
    isActive: boolean;
};

/**
 * A generic, high-performance object pool for managing and reusing objects.
 * This implementation uses a partitioning strategy to make 'releaseAll' an
 * instantaneous O(1) operation, eliminating garbage collection and stalls.
 */
export class ObjectPool<T extends Poolable> {
    private pool: T[];
    private factory: () => T;
    private activeCount: number;
    private name: string;

    /**
     * Creates an instance of ObjectPool.
     * @param factory A function that creates a new object of type T.
     * @param initialSize The number of objects to pre-allocate.
     * @param name A descriptive name for debugging purposes.
     */
    constructor(factory: () => T, initialSize: number, name: string) {
        this.factory = factory;
        this.pool = [];
        this.activeCount = 0;
        this.name = name;
        
        // Pre-warm the pool with objects.
        for (let i = 0; i < initialSize; i++) {
            const obj = this.factory();
            this.pool.push(obj);
        }
    }

    /**
     * Retrieves an inactive object from the pool, marks it as active, and returns it.
     * This is an O(1) operation.
     * @returns An active object of type T.
     */
    public get(): T | null {
        if (this.activeCount >= this.pool.length) {
            // Pool is exhausted, create a new object and add it to the pool.
            // This is a fallback to prevent crashing if a pool is undersized.
            console.warn(`Object pool '${this.name}' is exhausted. Consider increasing its initial size.`);
            const newObj = this.factory();
            this.pool.push(newObj);
        }
        
        const obj = this.pool[this.activeCount];
        obj.isActive = true;
        this.activeCount++;
        
        return obj;
    }

    /**
     * Marks an object as inactive by swapping it with the last active object.
     * This maintains the contiguous block of active objects for high performance.
     * @param item The object to release.
     */
    public release(item: T): void {
        const itemIndex = this.pool.indexOf(item);

        // Check if the item is actually active before releasing
        if (itemIndex < 0 || itemIndex >= this.activeCount) {
            return; // Not an active item or not in pool
        }

        this.activeCount--;
        
        // Swap the released item with the last active item
        const lastActiveItem = this.pool[this.activeCount];
        this.pool[this.activeCount] = item;
        this.pool[itemIndex] = lastActiveItem;
        
        item.isActive = false;
    }
    
    /**
     * Instantly deactivates all objects in the pool. This is an O(1) operation
     * and is the key to preventing performance stalls between levels.
     */
    public releaseAll(): void {
        // The isActive flags of objects will be stale, but the pool's integrity
        // is maintained by activeCount. The flags will be corrected on the next `get`.
        this.activeCount = 0;
    }

    /**
     * Returns an array of all active objects in the pool.
     * This is a very fast operation as it slices a known contiguous block of memory.
     * @returns An array of active objects.
     */
    public getActiveObjects(): T[] {
        // Return a slice of the pool containing only the active objects.
        return this.pool.slice(0, this.activeCount);
    }
}