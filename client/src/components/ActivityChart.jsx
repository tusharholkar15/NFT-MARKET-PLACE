import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { ethers } from "ethers";

const ActivityChart = ({ data }) => {
  // Filter only 'Bid' and 'Sold' events and format for chart
  const chartData = data
    .filter((event) => event.type === "Bid" || event.type === "Sold" || event.type === "Settled")
    .map((event, index) => ({
      name: `Point ${index + 1}`,
      price: parseFloat(ethers.utils.formatEther(event.amount || "0")),
    }))
    .reverse();

  if (chartData.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-surface/30 rounded-2xl border border-surface-border/50">
        <div className="text-4xl mb-4">📉</div>
        <p className="text-gray-500 text-sm">Need at least 2 bids to generate chart data.</p>
      </div>
    );
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-dark-800 border border-surface-border p-3 rounded-xl shadow-xl backdrop-blur-md">
          <p className="text-xs text-gray-400 mb-1">Price</p>
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold text-white">
              {payload[0].value.toFixed(4)} ETH
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-64 mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(255,255,255,0.05)"
            vertical={false}
          />
          <XAxis 
            dataKey="name" 
            hide 
          />
          <YAxis
            stroke="#64748b"
            fontSize={10}
            axisLine={false}
            tickLine={false}
            tickFormatter={(val) => `${val} ETH`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="price"
            stroke="#7c3aed"
            strokeWidth={3}
            fillOpacity={1}
            fill="url(#colorPrice)"
            animationDuration={1500}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ActivityChart;
