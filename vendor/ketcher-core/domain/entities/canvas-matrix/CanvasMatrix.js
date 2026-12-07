/****************************************************************************
 * Copyright 2021 EPAM Systems
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *    http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ***************************************************************************/
'use strict';

Object.defineProperty(exports, '__esModule', { value: true });

var MonomerToAtomBond = require('../MonomerToAtomBond.js');
var Matrix = require('./Matrix.js');
var Connection = require('./Connection.js');
var Cell = require('./Cell.js');
var _ = require('lodash');

class CanvasMatrix {
  chainsCollection;
  matrixConfig;
  matrix;
  initialMatrixWidth;
  monomerToCell = new Map();
  polymerBondToCells = new Map();
  polymerBondToConnections = new Map();
  constructor(chainsCollection, matrixConfig = {
    initialMatrix: new Matrix.Matrix()
  }) {
    this.chainsCollection = chainsCollection;
    this.matrixConfig = matrixConfig;
    this.matrix = new Matrix.Matrix();
    this.initialMatrixWidth = this.matrixConfig.initialMatrix.width;
    this.fillCells();
  }
  fillConnectionsOffset(direction, increaseOffset = (connection, increaseValue) => {
    if (_.isNumber(increaseValue)) {
      connection.xOffset = increaseValue;
    } else {
      connection.xOffset++;
    }
  }, getOffset = connection => connection.xOffset) {
    const currentConnections = new Map();
    let iterationMethod;
    if (direction === 180) {
      iterationMethod = this.matrix.forEach.bind(this.matrix);
    } else if (direction === 0) {
      iterationMethod = this.matrix.forEachRightToLeft.bind(this.matrix);
    } else {
      iterationMethod = this.matrix.forEachBottomToTop.bind(this.matrix);
    }
    iterationMethod(cell => {
      const biggestOffsetInCell = cell.connections.reduce((biggestOffset, connection) => {
        return Math.max(getOffset(connection), biggestOffset);
      }, 0);
      cell.connections.forEach(connection => {
        if (connection.direction !== direction || connection.connectedNode) {
          return;
        }
        if (!currentConnections.has(connection.polymerBond)) {
          const polymerBondConnections = this.polymerBondToConnections.get(connection.polymerBond);
          polymerBondConnections?.forEach(polymerBondConnection => {
            increaseOffset(polymerBondConnection, biggestOffsetInCell);
          });
          currentConnections.set(connection.polymerBond, new Set(polymerBondConnections));
        }
      });
      cell.connections.forEach(connection => {
        if (!connection.connectedNode || connection.direction !== direction && !currentConnections.has(connection.polymerBond)) {
          return;
        }
        if (currentConnections.has(connection.polymerBond)) {
          currentConnections.delete(connection.polymerBond);
          currentConnections.forEach(connections => {
            Array.from(connections.values()).forEach(currentConnection => {
              increaseOffset(currentConnection);
            });
          });
        } else {
          currentConnections.set(connection.polymerBond, new Set(this.polymerBondToConnections.get(connection.polymerBond)));
        }
      });
      if (cell.x === 0 && direction !== 90 || cell.y === 0 && direction === 90) {
        currentConnections.clear();
      }
      Array.from(currentConnections.keys()).forEach(polymerBond => {
        const polymerBondConnections = this.polymerBondToConnections.get(polymerBond);
        if (polymerBondConnections?.every(connection => !cell.connections.includes(connection))) {
          currentConnections.delete(polymerBond);
        }
      });
    });
  }
  fillRightConnectionsOffset() {
    const direction = 0;
    const handledConnections = new Set();
    this.matrix.forEach(cell => {
      const biggestOffsetInCell = cell.connections.reduce((biggestOffset, connection) => {
        return Math.max(connection.xOffset, biggestOffset);
      }, 0);
      cell.connections.forEach(connection => {
        if (connection.direction !== direction) {
          return;
        }
        if (connection.xOffset <= biggestOffsetInCell) {
          const polymerBondConnections = this.polymerBondToConnections.get(connection.polymerBond);
          polymerBondConnections?.forEach(polymerBondConnection => {
            polymerBondConnection.xOffset = biggestOffsetInCell;
          });
          handledConnections.add(connection.polymerBond);
        }
      });
    });
    handledConnections.forEach(polymerBond => {
      const polymerBondConnections = this.polymerBondToConnections.get(polymerBond);
      polymerBondConnections?.forEach(polymerBondConnection => {
        if (polymerBondConnection.direction !== direction) {
          return;
        }
        polymerBondConnection.xOffset++;
      });
    });
  }
  fillCells() {
    for (let rowNumber = 0; rowNumber < this.matrixConfig.initialMatrix.height; rowNumber++) {
      for (let columnNumber = 0; columnNumber < this.initialMatrixWidth; columnNumber++) {
        const initialMatrixCell = this.matrixConfig.initialMatrix.get(rowNumber, columnNumber);
        if (!initialMatrixCell) {
          this.matrix.set(rowNumber, columnNumber, new Cell.Cell(null, [], columnNumber, rowNumber));
          continue;
        }
        const cell = new Cell.Cell(initialMatrixCell.node, [], columnNumber, rowNumber, initialMatrixCell.monomer);
        this.matrix.set(rowNumber, columnNumber, cell);
        if (initialMatrixCell.monomer) {
          this.monomerToCell.set(initialMatrixCell.monomer, cell);
        }
      }
    }
    const monomerToNode = this.chainsCollection.monomerToNode;
    const handledConnections = new Set();
    this.matrix.forEach(cell => {
      const monomer = cell.monomer;
      monomer?.forEachBond(polymerBond => {
        if (polymerBond instanceof MonomerToAtomBond.MonomerToAtomBond) {
          return;
        }
        if ((polymerBond.isSideChainConnection || polymerBond.isOverlappedByMonomer) && !handledConnections.has(polymerBond)) {
          const anotherMonomer = polymerBond.getAnotherMonomer(monomer);
          const connectedNode = monomerToNode.get(anotherMonomer);
          const connectedCell = this.monomerToCell.get(anotherMonomer);
          if (!connectedCell) {
            return;
          }
          const xDistance = connectedCell.x - cell.x;
          const yDistance = connectedCell.y - cell.y;
          const xDirection = xDistance > 0 ? 0 : 180;
          const yDirection = yDistance > 0 ? 90 : 270;
          let xDistanceAbsolute = Math.abs(xDistance);
          let yDistanceAbsolute = Math.abs(yDistance);
          const isVertical = xDistanceAbsolute === 0;
          let connection = new Connection.Connection(connectedNode, isVertical ? 90 : xDirection, isVertical, polymerBond, 0, 0);
          cell.connections.push(connection);
          this.polymerBondToCells.set(polymerBond, [cell]);
          this.polymerBondToConnections.set(polymerBond, [connection]);
          let nextCellX = cell.x;
          let nextCellY = cell.y;
          while (xDistanceAbsolute > 1) {
            nextCellX += Math.sign(xDistance);
            const nextCellToHandle = this.matrix.get(nextCellY, nextCellX);
            connection = new Connection.Connection(null, xDirection, isVertical, polymerBond, 0, 0);
            nextCellToHandle.connections.push(connection);
            this.polymerBondToCells.get(polymerBond)?.push(nextCellToHandle);
            this.polymerBondToConnections.get(polymerBond)?.push(connection);
            xDistanceAbsolute--;
          }
          while (yDistanceAbsolute > 1) {
            nextCellY += Math.sign(yDistance);
            const nextCellToHandle = this.matrix.get(nextCellY, nextCellX);
            connection = new Connection.Connection(null, yDirection, isVertical, polymerBond, 0, 0);
            nextCellToHandle.connections.push(connection);
            this.polymerBondToCells.get(polymerBond)?.push(nextCellToHandle);
            this.polymerBondToConnections.get(polymerBond)?.push(connection);
            yDistanceAbsolute--;
          }
          nextCellX += Math.sign(xDistance);
          nextCellY += Math.sign(yDistance);
          const lastCellToHandle = this.matrix.get(nextCellY, nextCellX);
          connection = new Connection.Connection(connectedNode, isVertical ? yDirection : {
            x: xDistance === 0 ? 0 : xDirection,
            y: yDirection
          }, isVertical, polymerBond, 0, 0);
          lastCellToHandle.connections.push(connection);
          this.polymerBondToCells.get(polymerBond)?.push(lastCellToHandle);
          this.polymerBondToConnections.get(polymerBond)?.push(connection);
          handledConnections.add(polymerBond);
        }
      });
    });
    this.fillConnectionsOffset(180);
    this.fillRightConnectionsOffset();
    this.fillConnectionsOffset(0);
    this.fillConnectionsOffset(90, (connection, increaseValue) => {
      if (_.isNumber(increaseValue)) {
        connection.yOffset = increaseValue;
      } else {
        connection.yOffset++;
      }
    }, connection => connection.yOffset);
  }
}

exports.CanvasMatrix = CanvasMatrix;
//# sourceMappingURL=CanvasMatrix.js.map
