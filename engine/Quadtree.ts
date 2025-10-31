// A standard, region-based Quadtree implementation for efficient 2D collision detection.
// This data structure recursively subdivides the game space into quadrants, allowing for
// rapid querying of objects within a specific area, dramatically reducing the number of
// collision checks needed per frame.

export class Rectangle {
    x: number;
    y: number;
    width: number;
    height: number;
    
    constructor(x: number, y: number, width: number, height: number) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }
    
    intersects(other: Rectangle): boolean {
        // Returns true if this rectangle intersects with another one.
        return !(
            other.x > this.x + this.width ||
            other.x + other.width < this.x ||
            other.y > this.y + this.height ||
            other.y + other.height < this.y
        );
    }
}

export interface QuadtreeObject<T> {
    bounds: Rectangle;
    data: T;
}

export class Quadtree<T> {
    private maxObjects: number;
    private maxLevels: number;
    private level: number;
    private objects: QuadtreeObject<T>[];
    private nodes: Quadtree<T>[];
    private bounds: Rectangle;

    /**
     * @param bounds The Rectangle object representing the boundary of this quadtree node.
     * @param maxObjects (optional) The maximum number of objects a node can hold before it splits. Default: 10.
     * @param maxLevels (optional) The deepest level that the quadtree can be. Default: 4.
     * @param level (optional) The current level of the node. Default: 0.
     */
    constructor(bounds: Rectangle, maxObjects = 10, maxLevels = 4, level = 0) {
        this.bounds = bounds;
        this.maxObjects = maxObjects;
        this.maxLevels = maxLevels;
        this.level = level;
        this.objects = [];
        this.nodes = [];
    }
    
    /**
     * Clears the quadtree by recursively clearing all objects from all nodes.
     */
    public clear() {
        this.objects = [];
        this.nodes = [];
    }

    /**
     * Splits the node into 4 subnodes.
     */
    private split() {
        const nextLevel = this.level + 1;
        const subWidth = this.bounds.width / 2;
        const subHeight = this.bounds.height / 2;
        const x = this.bounds.x;
        const y = this.bounds.y;

        // top right node
        this.nodes[0] = new Quadtree(new Rectangle(x + subWidth, y, subWidth, subHeight), this.maxObjects, this.maxLevels, nextLevel);
        // top left node
        this.nodes[1] = new Quadtree(new Rectangle(x, y, subWidth, subHeight), this.maxObjects, this.maxLevels, nextLevel);
        // bottom left node
        this.nodes[2] = new Quadtree(new Rectangle(x, y + subHeight, subWidth, subHeight), this.maxObjects, this.maxLevels, nextLevel);
        // bottom right node
        this.nodes[3] = new Quadtree(new Rectangle(x + subWidth, y + subHeight, subWidth, subHeight), this.maxObjects, this.maxLevels, nextLevel);
    }
    
    /**
     * Determine which node the object belongs to. -1 means object cannot completely fit within a child node and is part of the parent node.
     */
    private getIndex(rect: Rectangle): number {
        let index = -1;
        const verticalMidpoint = this.bounds.x + (this.bounds.width / 2);
        const horizontalMidpoint = this.bounds.y + (this.bounds.height / 2);

        // Object can completely fit within the top quadrants
        const topQuadrant = (rect.y < horizontalMidpoint && rect.y + rect.height < horizontalMidpoint);
        // Object can completely fit within the bottom quadrants
        const bottomQuadrant = (rect.y > horizontalMidpoint);

        // Object can completely fit within the left quadrants
        if (rect.x < verticalMidpoint && rect.x + rect.width < verticalMidpoint) {
            if (topQuadrant) {
                index = 1; // top left
            } else if (bottomQuadrant) {
                index = 2; // bottom left
            }
        // Object can completely fit within the right quadrants
        } else if (rect.x > verticalMidpoint) {
            if (topQuadrant) {
                index = 0; // top right
            } else if (bottomQuadrant) {
                index = 3; // bottom right
            }
        }
        return index;
    }
    
    /**
     * Insert the object into the quadtree. If the node exceeds the capacity, it will split and add all objects to their corresponding nodes.
     */
    public insert(obj: QuadtreeObject<T>) {
        if (this.nodes.length) {
            const index = this.getIndex(obj.bounds);
            if (index !== -1) {
                this.nodes[index].insert(obj);
                return;
            }
        }

        this.objects.push(obj);

        if (this.objects.length > this.maxObjects && this.level < this.maxLevels) {
            if (!this.nodes.length) {
                this.split();
            }

            let i = 0;
            while (i < this.objects.length) {
                const index = this.getIndex(this.objects[i].bounds);
                if (index !== -1) {
                    this.nodes[index].insert(this.objects.splice(i, 1)[0]);
                } else {
                    i++;
                }
            }
        }
    }
    
    /**
     * Return all objects that could collide with the given object.
     */
    public retrieve(rect: Rectangle): QuadtreeObject<T>[] {
        const returnObjects = [...this.objects];
        
        if (this.nodes.length) {
            const index = this.getIndex(rect);
            if (index !== -1) {
                returnObjects.push(...this.nodes[index].retrieve(rect));
            } else {
                // If the rect doesn't fit in a sub-quadrant, it could be overlapping multiple, so check all
                for (let i = 0; i < this.nodes.length; i++) {
                     if (this.nodes[i].bounds.intersects(rect)) {
                        returnObjects.push(...this.nodes[i].retrieve(rect));
                     }
                }
            }
        }
        
        return returnObjects;
    }
}